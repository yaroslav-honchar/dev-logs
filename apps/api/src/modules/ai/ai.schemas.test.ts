import {
  AI_TRACE_MAX_NOTE_LENGTH,
  AI_TRACE_MAX_TOOL_NAME_LENGTH,
  aiTaskImprovementInputSchema,
  aiTaskImprovementSchema,
  aiTraceSchema,
  TASK_MAX_DESCRIPTION_LENGTH,
  TASK_MAX_TITLE_LENGTH,
  taskCreateInputSchema,
} from "@packages/contract";
import { describe, expect, it } from "vitest";

const TITLE = "Fix the login page";
const DESCRIPTION = "The login page breaks when the password has a space";

describe("aiTaskImprovementInputSchema", () => {
  const parse = (value: unknown) => aiTaskImprovementInputSchema.safeParse(value);
  const failedFields = (value: unknown) => {
    const result = parse(value);
    return result.success ? [] : result.error.issues.map((issue) => issue.path[0]);
  };

  it("accepts the minimum lengths and trims the text", () => {
    expect(parse({ title: "a".repeat(10), description: "b".repeat(30) }).success).toBe(true);
    expect(parse({ title: `  ${TITLE}  `, description: `\n${DESCRIPTION} ` }).data).toEqual({
      title: TITLE,
      description: DESCRIPTION,
    });
  });

  it("counts length after trimming: a short text padded with spaces is too short", () => {
    expect(failedFields({ title: "   fix it   ", description: DESCRIPTION })).toEqual(["title"]);
    expect(failedFields({ title: TITLE, description: `   ${"b".repeat(29)}   ` })).toEqual(["description"]);
  });

  it("rejects one character below each minimum, naming the field", () => {
    expect(failedFields({ title: "a".repeat(9), description: DESCRIPTION })).toEqual(["title"]);
    expect(failedFields({ title: TITLE, description: "b".repeat(29) })).toEqual(["description"]);
  });

  it("accepts the maximum lengths and rejects one more", () => {
    const longest = { title: "a".repeat(TASK_MAX_TITLE_LENGTH), description: "b".repeat(TASK_MAX_DESCRIPTION_LENGTH) };
    expect(parse(longest).success).toBe(true);
    expect(failedFields({ ...longest, title: `${longest.title}a` })).toEqual(["title"]);
    expect(failedFields({ ...longest, description: `${longest.description}b` })).toEqual(["description"]);
  });

  it("rejects missing fields and values that are not text", () => {
    expect(failedFields({ description: DESCRIPTION })).toEqual(["title"]);
    expect(failedFields({ title: TITLE })).toEqual(["description"]);
    expect(failedFields({ title: 12345678901, description: DESCRIPTION })).toEqual(["title"]);
    expect(failedFields({ title: TITLE, description: null })).toEqual(["description"]);
    expect(parse(undefined).success).toBe(false);
  });
});

describe("aiTaskImprovementSchema", () => {
  const trace = { status: "completed", steps: [] };
  const parse = (proposal: unknown) => aiTaskImprovementSchema.safeParse({ proposal, trace });

  it("accepts a proposal that can be saved as a task", () => {
    const proposal = { title: "t".repeat(TASK_MAX_TITLE_LENGTH), description: "d".repeat(TASK_MAX_DESCRIPTION_LENGTH) };
    expect(parse(proposal).success).toBe(true);
    expect(taskCreateInputSchema.safeParse(proposal).success).toBe(true);
  });

  it("rejects a title of 201 characters and a whitespace-only title (a task cannot be saved with it)", () => {
    expect(parse({ title: "t".repeat(TASK_MAX_TITLE_LENGTH + 1), description: "" }).success).toBe(false);
    expect(parse({ title: "   ", description: "" }).success).toBe(false);
    expect(parse({ title: "", description: "" }).success).toBe(false);
  });

  it("rejects a description over 5000 characters", () => {
    expect(parse({ title: TITLE, description: "d".repeat(TASK_MAX_DESCRIPTION_LENGTH + 1) }).success).toBe(false);
  });
});

describe("aiTraceSchema", () => {
  const parse = (steps: unknown[]) => aiTraceSchema.safeParse({ status: "completed", steps });
  const modelCall = { kind: "model-call", outcome: "valid", durationMs: 5, inputTokens: 10, outputTokens: null };
  const toolCall = { kind: "tool-call", tool: "count", outcome: "rejected", durationMs: 0, note: "count:too_small" };

  it("accepts model calls and tool calls", () => {
    expect(parse([modelCall, toolCall]).success).toBe(true);
    expect(parse([{ ...modelCall, outcome: "invalid", note: "title:too_big" }, { ...toolCall, outcome: "failed" }]).success).toBe(true);
  });

  it("allows only the outcomes of the step's kind", () => {
    expect(parse([{ ...modelCall, outcome: "rejected" }]).success).toBe(false);
    expect(parse([{ ...toolCall, outcome: "invalid" }]).success).toBe(false);
  });

  it("requires the tool name on a tool call and no tokens", () => {
    const { tool: _tool, ...withoutTool } = toolCall;
    expect(parse([withoutTool]).success).toBe(false);
    expect(parse([{ ...toolCall, tool: "t".repeat(AI_TRACE_MAX_TOOL_NAME_LENGTH + 1) }]).success).toBe(false);
    expect(parse([{ ...modelCall, inputTokens: undefined }]).success).toBe(false);
  });

  it("bounds the note and names the limit statuses", () => {
    expect(parse([{ ...modelCall, note: "n".repeat(AI_TRACE_MAX_NOTE_LENGTH + 1) }]).success).toBe(false);
    expect(aiTraceSchema.safeParse({ status: "step-limit", steps: [] }).success).toBe(true);
    expect(aiTraceSchema.safeParse({ status: "time-limit", steps: [] }).success).toBe(true);
    expect(aiTraceSchema.safeParse({ status: "failed", steps: [] }).success).toBe(false);
  });
});
