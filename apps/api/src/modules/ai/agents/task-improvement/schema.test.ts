import { TASK_MAX_DESCRIPTION_LENGTH, TASK_MAX_TITLE_LENGTH } from "@packages/contract";
import { describe, expect, it } from "vitest";
import { z } from "zod";

import { SystemClock } from "../../../../shared/clock/system-clock";
import { LoggerService } from "../../../../shared/logger/logger.service";
import { InvalidAgentOutputError } from "../../ai.errors";
import { AgentIssueFormatter } from "../../runtime/agent-issue.formatter";
import { AgentRuntime } from "../../runtime/agent.runtime";
import { FakeLlmClient, type FakeLlmScript } from "../../testing/fake.llm-client";
import {
  TASK_IMPROVEMENT_AGENT_NAME,
  TASK_IMPROVEMENT_HEADINGS,
  TASK_IMPROVEMENT_OUTPUT_NAME,
  TASK_IMPROVEMENT_TEMPLATE_MESSAGES,
  TASK_IMPROVEMENT_TITLE_MESSAGES,
} from "./constants";
import { TaskImprovementPrompt } from "./prompt";
import { taskImprovementOutputSchema } from "./schema";

class SilentLogger extends LoggerService {
  override info(): void {}
}

const TITLE = "Fix login with a space in the password";
const DESCRIPTION = TASK_IMPROVEMENT_HEADINGS.en.map((heading) => `${heading}\n-`).join("\n\n");
const NO_NOTES = TASK_IMPROVEMENT_HEADINGS.en.slice(0, 3).map((heading) => `${heading}\n-`).join("\n\n");

describe("taskImprovementOutputSchema", () => {
  const parse = (value: unknown) => taskImprovementOutputSchema.safeParse(value);

  it("accepts a proposal in the template and trims the title", () => {
    expect(parse({ title: `  ${TITLE}  `, description: DESCRIPTION }).data).toEqual({ title: TITLE, description: DESCRIPTION });
  });

  it("keeps the task limits: 1-200 characters of title, at most 5000 of description", () => {
    const failedPaths = (value: unknown) => parse(value).error?.issues.map((issue) => issue.path.join(".")) ?? [];

    expect(failedPaths({ title: "a".repeat(TASK_MAX_TITLE_LENGTH + 1), description: DESCRIPTION })).toEqual(["title"]);
    expect(failedPaths({ title: "   ", description: DESCRIPTION })).toEqual(["title"]);

    const longest = `${DESCRIPTION}\n${"a".repeat(TASK_MAX_DESCRIPTION_LENGTH - DESCRIPTION.length - 1)}`;

    expect(parse({ title: TITLE, description: longest }).success).toBe(true);
    expect(failedPaths({ title: TITLE, description: `${longest}a` })).toContain("description");
  });

  it("rejects missing fields", () => {
    expect(parse({ title: TITLE }).success).toBe(false);
    expect(parse({ description: DESCRIPTION }).success).toBe(false);
  });

  it("rejects a broken template on the description with a fixed message", () => {
    const issues = parse({ title: TITLE, description: NO_NOTES }).error?.issues;

    expect(issues).toEqual([
      expect.objectContaining({
        code: "custom",
        path: ["description"],
        message: TASK_IMPROVEMENT_TEMPLATE_MESSAGES["missing-or-reordered"],
      }),
    ]);
  });

  it.each([
    ["a line feed", "Fix login\nDONE", "line-break"],
    ["a carriage return", "Fix login\r\nDONE", "line-break"],
    ["a line separator", "Fix login\u2028DONE", "line-break"],
    ["a tab", "Fix login\twith a space", "control-character"],
    ["a NUL", "Fix login\u0000 with a space", "control-character"],
    ["a right-to-left override", "Fix login \u202Eecaps a htiw", "control-character"],
    ["a left-to-right embedding", "Fix login \u202Awith a space", "control-character"],
    ["a first-strong isolate", "Fix login \u2068with a space\u2069", "control-character"],
    ["a final full stop", "Fix login with a space in the password.", "full-stop"],
    ["a final full stop before trailing spaces", "Fix login with a space in the password.  ", "full-stop"],
  ] as const)("rejects a title with %s with a fixed message", (_, title, problem) => {
    const issues = parse({ title, description: DESCRIPTION }).error?.issues;

    expect(issues).toEqual([
      expect.objectContaining({ code: "custom", path: ["title"], message: TASK_IMPROVEMENT_TITLE_MESSAGES[problem] }),
    ]);
  });

  it("accepts a title with a full stop inside it and other punctuation at the end", () => {
    for (const title of ["Update Node.js to the pinned version", "Fix the export (CSV)", "Додати фільтр за виконавцем?"]) {
      expect(parse({ title, description: DESCRIPTION }).success, title).toBe(true);
    }
  });

  it("reports a title problem and a template problem together", () => {
    const paths = parse({ title: "Fix login.", description: NO_NOTES }).error?.issues.map((issue) => issue.path.join("."));

    expect(paths).toEqual(["title", "description"]);
  });

  it("converts to a strict JSON schema: both fields required, no other fields", () => {
    const jsonSchema = z.toJSONSchema(taskImprovementOutputSchema, { target: "draft-7" });

    expect(jsonSchema).toMatchObject({
      type: "object",
      required: ["title", "description"],
      additionalProperties: false,
      properties: { title: { type: "string" }, description: { type: "string" } },
    });
  });
});

describe("taskImprovementOutputSchema in the runtime (AC-BE-07, AC-BE-08)", () => {
  const prompt = new TaskImprovementPrompt();

  function run(script: FakeLlmScript) {
    const client = new FakeLlmClient(script);
    const runtime = new AgentRuntime(client, new SystemClock(), new SilentLogger(), new AgentIssueFormatter());

    const { instructions, input } = prompt.build({ title: "login broken with space", description: "login fails when the password has a space" });

    const result = runtime.run({
      agent: TASK_IMPROVEMENT_AGENT_NAME,
      model: "test-model",
      instructions,
      input,
      output: { name: TASK_IMPROVEMENT_OUTPUT_NAME, schema: taskImprovementOutputSchema },
      limits: { maxSteps: 2, overallTimeoutMs: 60_000, maxOutputTokens: 4000 },
    });

    return { client, result };
  }

  it("repairs a missing section once, telling the model what is wrong", async () => {
    const { client, result } = run([
      { text: JSON.stringify({ title: TITLE, description: NO_NOTES }) },
      { text: JSON.stringify({ title: TITLE, description: DESCRIPTION }) },
    ]);

    await expect(result).resolves.toMatchObject({ status: "completed", output: { title: TITLE, description: DESCRIPTION } });
    const repair = client.calls[1]?.input.at(-1);

    expect(repair).toMatchObject({ type: "message" });
    expect(JSON.stringify(repair)).toContain(TASK_IMPROVEMENT_TEMPLATE_MESSAGES["missing-or-reordered"]);

    const trace = (await result).trace.steps;

    expect(trace.map((step) => step.outcome)).toEqual(["invalid", "valid"]);
    expect(trace[0]?.note).toBe("description:custom");
  });

  it("repairs a title that ends with a full stop once, telling the model what is wrong", async () => {
    const { client, result } = run([
      { text: JSON.stringify({ title: `${TITLE}.`, description: DESCRIPTION }) },
      { text: JSON.stringify({ title: TITLE, description: DESCRIPTION }) },
    ]);

    await expect(result).resolves.toMatchObject({ status: "completed", output: { title: TITLE } });
    expect(JSON.stringify(client.calls[1]?.input.at(-1))).toContain(TASK_IMPROVEMENT_TITLE_MESSAGES["full-stop"]);
    expect((await result).trace.steps[0]?.note).toBe("title:custom");
  });

  it("fails with invalid agent output when the repair still breaks the template", async () => {
    const answer = { text: JSON.stringify({ title: TITLE, description: "Fixed. OK" }) };
    const { client, result } = run([answer, answer]);

    await expect(result).rejects.toBeInstanceOf(InvalidAgentOutputError);
    expect(client.calls).toHaveLength(2);
  });
});
