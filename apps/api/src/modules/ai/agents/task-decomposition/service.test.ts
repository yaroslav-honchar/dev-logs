import type { Task } from "@packages/contract";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SystemClock } from "../../../../shared/clock/system-clock";
import { NotFoundError } from "../../../../shared/errors/not-found.error";
import { LoggerService } from "../../../../shared/logger/logger.service";
import { type TasksService } from "../../../tasks";
import { SubtaskDepthError } from "../../../tasks/tasks.errors";
import { AiUnavailableError, InvalidAgentOutputError } from "../../ai.errors";
import { AgentIssueFormatter } from "../../runtime/agent-issue.formatter";
import { AgentRuntime } from "../../runtime/agent.runtime";
import { FakeLlmClient, type FakeLlmReply, type FakeLlmScript } from "../../testing/fake.llm-client";
import { TASK_DECOMPOSITION_LIMITS, TASK_DECOMPOSITION_MODEL } from "./config";
import { LIST_SUBTASKS_REPEAT_MESSAGE, LIST_SUBTASKS_TOOL_NAME } from "./constants";
import { TaskDecompositionPrompt } from "./prompt";
import { TaskDecompositionService } from "./service";

class SilentLogger extends LoggerService {
  override info(): void {}
}

const TASK_ID = "0198f2f0-4b5a-7c3e-8f10-000000000001";
const OTHER_ID = "0198f2f0-4b5a-7c3e-8f10-000000000002";
const SUBTASK_ID = "0198f2f0-4b5a-7c3e-8f10-000000000003";

const task = (id: string, overrides: Partial<Task> = {}): Task => ({
  id,
  title: `Saved title ${id.slice(-1)}`,
  description: `Saved description ${id.slice(-1)}`,
  status: "todo",
  priority: "medium",
  estimateMinutes: null,
  parent: null,
  assignee: null,
  subtaskCount: 0,
  subtaskDoneCount: 0,
  createdAt: "2026-01-01T10:00:00.000Z",
  updatedAt: "2026-01-01T10:00:00.000Z",
  ...overrides,
});

const subtask = (parentId: string, title: string, description = "", status: Task["status"] = "todo"): Task =>
  task(`${parentId.slice(0, -1)}${title.length % 10}`, { title, description, status, parent: { id: parentId, title: "parent" } });

const asReply = (value: unknown): FakeLlmReply => ({ text: JSON.stringify(value) });
const proposalsReply = (...titles: string[]) =>
  asReply({ outcome: { kind: "proposals", proposals: titles.map((title) => ({ title, description: "Do it" })) } });
const toolReply = (args: unknown = {}): FakeLlmReply => ({
  toolCalls: [{ callId: "call-1", name: LIST_SUBTASKS_TOOL_NAME, arguments: JSON.stringify(args) }],
});

describe("TaskDecompositionService", () => {
  let tasksById: Map<string, Task>;
  let listSubtasks: ReturnType<typeof vi.fn<(parentId: string) => Promise<Task[]>>>;

  beforeEach(() => {
    vi.useFakeTimers();
    tasksById = new Map([
      [TASK_ID, task(TASK_ID)],
      [OTHER_ID, task(OTHER_ID)],
      [SUBTASK_ID, task(SUBTASK_ID, { parent: { id: TASK_ID, title: "Saved title 1" } })],
    ]);
    listSubtasks = vi.fn((parentId: string) => {
      const byParent: Record<string, Task[]> = {
        [TASK_ID]: [subtask(TASK_ID, "Write the draft", "First version", "done"), subtask(TASK_ID, "Review it", "", "todo")],
        [OTHER_ID]: [subtask(OTHER_ID, "Other task secret", "SECRET-OTHER")],
      };
      return Promise.resolve(byParent[parentId] ?? []);
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  function setup(script: FakeLlmScript) {
    const client = new FakeLlmClient(script);
    const runtime = new AgentRuntime(client, new SystemClock(), new SilentLogger(), new AgentIssueFormatter());

    const tasks = {
      getTopLevel: (id: string) => {
        const found = tasksById.get(id);
        if (!found) return Promise.reject(new NotFoundError("Task"));

        return found.parent === null ? Promise.resolve(found) : Promise.reject(new SubtaskDepthError());
      },
      listSubtasks,
    };
    const prompt = new TaskDecompositionPrompt();

    return { client, service: new TaskDecompositionService(runtime, prompt, tasks as unknown as TasksService) };
  }

  describe("one outcome with the trace (AC-BE-01, AC-BE-02)", () => {
    it.each([
      ["not worth splitting", { kind: "not-worth-splitting", reason: "It is one step" }],
      ["needs more detail", { kind: "needs-detail", missingPoints: ["What is the deadline?"] }],
    ])("returns %s", async (_name, outcome) => {
      const { service } = setup([asReply({ outcome })]);

      const result = await service.decompose({ taskId: TASK_ID });

      expect(result.outcome).toEqual(outcome);
      expect(result.trace).toMatchObject({ status: "completed", steps: [{ kind: "model-call", outcome: "valid" }] });
    });

    it("returns proposals after the tool call, and the trace shows the tool by name", async () => {
      const { client, service } = setup([toolReply(), proposalsReply("Write the tests", "Update the docs")]);

      const result = await service.decompose({ taskId: TASK_ID });

      expect(result.outcome).toEqual({
        kind: "proposals",
        proposals: [
          { title: "Write the tests", description: "Do it" },
          { title: "Update the docs", description: "Do it" },
        ],
      });
      expect(result.trace.steps.map((step) => (step.kind === "tool-call" ? step.tool : step.kind))).toEqual([
        "model-call",
        LIST_SUBTASKS_TOOL_NAME,
        "model-call",
      ]);
      expect(client.calls[0]).toMatchObject({
        model: TASK_DECOMPOSITION_MODEL,
        maxOutputTokens: TASK_DECOMPOSITION_LIMITS.maxOutputTokens,
      });
      expect(client.calls[0]?.tools.map(({ name }) => name)).toEqual([LIST_SUBTASKS_TOOL_NAME]);
    });
  });

  describe("the saved task (AC-BE-03)", () => {
    it("gives the model the saved title and description inside the data blocks only", async () => {
      const { client, service } = setup([asReply({ outcome: { kind: "not-worth-splitting", reason: "x" } })]);

      await service.decompose({ taskId: TASK_ID });

      const [call] = client.calls;

      expect(call?.input).toEqual([
        { type: "message", text: expect.stringContaining("Saved title 1") as string },
      ]);
      expect(JSON.stringify(call?.input)).toContain("Saved description 1");
      expect(call?.instructions).not.toContain("Saved title");
    });
  });

  describe("refusals before any model call (AC-BE-04, AC-BE-05)", () => {
    it("rejects an unknown task with NotFoundError and calls neither the model nor the subtask list", async () => {
      const { client, service } = setup([toolReply()]);

      await expect(service.decompose({ taskId: "0198f2f0-4b5a-7c3e-8f10-0000000000ff" })).rejects.toBeInstanceOf(NotFoundError);

      expect(client.calls).toHaveLength(0);
      expect(listSubtasks).not.toHaveBeenCalled();
    });

    it("rejects a subtask with SubtaskDepthError without calling the model", async () => {
      const { client, service } = setup([toolReply()]);

      await expect(service.decompose({ taskId: SUBTASK_ID })).rejects.toBeInstanceOf(SubtaskDepthError);

      expect(client.calls).toHaveLength(0);
    });
  });

  describe("the tool reads only this task's subtasks (AC-BE-07)", () => {
    const toolResult = (client: FakeLlmClient) => {
      const item = client.calls[1]?.input.find((entry) => entry.type === "tool-result");
      return item?.type === "tool-result" ? item.output : undefined;
    };

    it("answers with title, description and status of the two subtasks, whatever arguments the model sends", async () => {
      const { client, service } = setup([toolReply({ taskId: OTHER_ID, parentId: OTHER_ID }), proposalsReply("Write the tests", "Update the docs")]);

      await service.decompose({ taskId: TASK_ID });

      expect(JSON.parse(toolResult(client) ?? "null")).toEqual({
        subtasks: [
          { title: "Write the draft", description: "First version", status: "done" },
          { title: "Review it", description: "", status: "todo" },
        ],
      });
      expect(toolResult(client)).not.toContain("SECRET-OTHER");
      expect(listSubtasks).toHaveBeenCalledTimes(1);
      expect(listSubtasks).toHaveBeenCalledWith(TASK_ID);
    });

    it("puts the list into the history once when the model calls the tool 8 times in one response", async () => {
      const calls = Array.from({ length: 8 }, (_, index) => ({ callId: `call-${index}`, name: LIST_SUBTASKS_TOOL_NAME, arguments: "{}" }));
      const { client, service } = setup([{ toolCalls: calls }, proposalsReply("Write the tests", "Update the docs")]);

      await service.decompose({ taskId: TASK_ID });

      const outputs = (client.calls[1]?.input ?? []).flatMap((entry) => (entry.type === "tool-result" ? [entry.output] : []));

      expect(outputs).toHaveLength(8);
      expect(outputs.filter((output) => output.includes("Write the draft"))).toHaveLength(1);
      expect(outputs.filter((output) => output === JSON.stringify(LIST_SUBTASKS_REPEAT_MESSAGE))).toHaveLength(7);
    });

    it("answers with an empty list for a task without subtasks", async () => {
      const { client, service } = setup([toolReply(), proposalsReply("Write the tests", "Update the docs")]);
      tasksById.set(SUBTASK_ID, task(SUBTASK_ID));

      await service.decompose({ taskId: SUBTASK_ID });

      expect(JSON.parse(toolResult(client) ?? "null")).toEqual({ subtasks: [] });
    });
  });

  describe("invalid output gets one repair (AC-BE-08, AC-BE-09)", () => {
    it("repairs a title that ends with a full stop", async () => {
      const { client, service } = setup([proposalsReply("Write the tests.", "Update the docs"), proposalsReply("Write the tests", "Update the docs")]);

      const result = await service.decompose({ taskId: TASK_ID });

      expect(result.outcome.kind).toBe("proposals");
      expect(client.calls).toHaveLength(2);
      expect(result.trace.steps[0]).toMatchObject({ outcome: "invalid", note: "outcome.proposals.0.title:custom" });
    });

    it("answers InvalidAgentOutputError when the repair is invalid too (502, not a 500)", async () => {
      const { client, service } = setup([proposalsReply("Write the tests.", "Update"), proposalsReply("Update the docs.", "Write")]);

      await expect(service.decompose({ taskId: TASK_ID })).rejects.toBeInstanceOf(InvalidAgentOutputError);

      expect(client.calls).toHaveLength(2);
    });

    it("repairs a title that repeats an existing subtask, ignoring case and spaces", async () => {
      const { client, service } = setup([proposalsReply("  REVIEW IT ", "Update the docs"), proposalsReply("Review the result", "Update the docs")]);

      const result = await service.decompose({ taskId: TASK_ID });

      expect(result.outcome).toMatchObject({ kind: "proposals", proposals: [{ title: "Review the result" }, { title: "Update the docs" }] });
      expect(client.calls).toHaveLength(2);
    });

    it("repairs two proposals with the same title", async () => {
      const { client, service } = setup([proposalsReply("Write tests", "write TESTS"), proposalsReply("Write tests", "Update the docs")]);

      await service.decompose({ taskId: TASK_ID });

      expect(client.calls).toHaveLength(2);
    });

    it("repairs an answer cut by the output limit", async () => {
      const { client, service } = setup([{ ...proposalsReply("Write tests", "Update docs"), truncated: true }, proposalsReply("Write tests", "Update docs")]);

      await service.decompose({ taskId: TASK_ID });

      expect(client.calls).toHaveLength(2);
    });

    it("does not treat a title that equals an existing subtask as valid when the repair repeats it", async () => {
      const { service } = setup([proposalsReply("Review it", "A"), proposalsReply("review it", "B")]);

      await expect(service.decompose({ taskId: TASK_ID })).rejects.toBeInstanceOf(InvalidAgentOutputError);
    });
  });

  describe("provider failure (AC-BE-09)", () => {
    it.each(["network", "auth", "quota", "timeout"] as const)("answers AiUnavailableError on %s", async (failure) => {
      const { service } = setup([{ failure }]);

      await expect(service.decompose({ taskId: TASK_ID })).rejects.toBeInstanceOf(AiUnavailableError);
    });
  });

  describe("limits (AC-BE-10)", () => {
    it("allows 3 model calls inside 60 s: the tool call, the answer and one repair", () => {
      expect(TASK_DECOMPOSITION_LIMITS).toMatchObject({ maxSteps: 3, overallTimeoutMs: 60_000 });
    });

    it("ends on the step limit with InvalidAgentOutputError (502) when the model asks for the tool on every call", async () => {
      const { client, service } = setup(() => toolReply());

      await expect(service.decompose({ taskId: TASK_ID })).rejects.toBeInstanceOf(InvalidAgentOutputError);

      expect(client.calls).toHaveLength(3);
    });

    it("ends on the time limit with AiUnavailableError (503) and makes no further call", async () => {
      const { client, service } = setup([
        { ...toolReply(), delayMs: 29_000 },
        { text: "not json", delayMs: 29_000 },
        { ...proposalsReply("Write tests", "Update docs"), delayMs: 20_000 },
        proposalsReply("Write tests", "Update docs"),
      ]);

      const outcome = service.decompose({ taskId: TASK_ID }).catch((error: unknown) => error);
      await vi.advanceTimersByTimeAsync(60_000);

      expect(await outcome).toBeInstanceOf(AiUnavailableError);
      expect(client.calls).toHaveLength(3);
    });
  });
});
