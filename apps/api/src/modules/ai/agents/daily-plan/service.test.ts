import type { Member, Task } from "@packages/contract";

import { aiDailyPlanResultSchema } from "@packages/contract";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { NotFoundError } from "../../../../shared/errors/not-found.error";
import { LoggerService } from "../../../../shared/logger/logger.service";
import { type MembersService } from "../../../members";
import { type TasksService } from "../../../tasks";
import { AiUnavailableError, InvalidAgentOutputError } from "../../ai.errors";
import { AgentIssueFormatter } from "../../runtime/agent-issue.formatter";
import { AgentRuntime } from "../../runtime/agent.runtime";
import { FakeLlmClient, type FakeLlmReply, type FakeLlmScript } from "../../testing/fake.llm-client";
import { DAILY_PLAN_LIMITS, DAILY_PLAN_MODEL } from "./config";
import { GET_TASK_TOOL_NAME, GET_TASK_UNAVAILABLE_MESSAGE, LIST_TASKS_TOOL_NAME } from "./constants";
import { DailyPlanPrompt } from "./prompt";
import { DailyPlanService } from "./service";
import { computeSignals } from "./signals";

class SilentLogger extends LoggerService {
  override info(): void {}
}

const NOW = new Date("2026-03-11T12:00:00.000Z");
const MEMBER_ID = "0198f2f0-4b5a-7c3e-8f10-aaaaaaaaaaaa";
const id = (n: number) => `0198f2f0-4b5a-7c3e-8f10-${String(n).padStart(12, "0")}`;

const task = (n: number, overrides: Partial<Task> = {}): Task => ({
  id: id(n),
  title: `Saved title ${n}`,
  description: `Saved description ${n}`,
  status: "todo",
  priority: "medium",
  estimateMinutes: null,
  parent: null,
  assignee: { id: MEMBER_ID, name: "Anna" },
  subtaskCount: 0,
  subtaskDoneCount: 0,
  createdAt: "2026-03-01T12:00:00.000Z",
  updatedAt: "2026-03-08T12:00:00.000Z",
  ...overrides,
});

const asReply = (value: unknown): FakeLlmReply => ({
  text: JSON.stringify(value),
  usage: { inputTokens: 10, outputTokens: 5 },
});
const planReply = (order: number[], blocked: number[] = []) =>
  asReply({
    order: order.map((n) => ({ taskId: id(n), reason: `Reason ${n}` })),
    blocked: blocked.map((n) => ({ taskId: id(n), note: `Note ${n}` })),
  });
const toolReply = (name: string, args: unknown = {}, callId = "call-1"): FakeLlmReply => ({
  toolCalls: [{ callId, name, arguments: JSON.stringify(args) }],
});

describe("DailyPlanService", () => {
  const considered = [task(1, { priority: "high", title: "First" }), task(2), task(3, { status: "blocked" })];
  let open: { tasks: Task[]; openCount: number };
  let listOpenAssigned: ReturnType<typeof vi.fn<(memberId: string, limit: number) => Promise<typeof open>>>;
  let getMember: ReturnType<typeof vi.fn<(memberId: string) => Promise<Member>>>;

  beforeEach(() => {
    vi.useFakeTimers();
    open = { tasks: considered, openCount: considered.length };
    listOpenAssigned = vi.fn(() => Promise.resolve(open));
    getMember = vi.fn((memberId: string) =>
      memberId === MEMBER_ID
        ? Promise.resolve({ id: MEMBER_ID, name: "Anna", createdAt: NOW.toISOString() })
        : Promise.reject(new NotFoundError("Member")));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  function setup(script: FakeLlmScript) {
    const client = new FakeLlmClient(script);
    const runtime = new AgentRuntime(client, { now: () => new Date() }, new SilentLogger(), new AgentIssueFormatter());

    const service = new DailyPlanService(
      runtime,
      new DailyPlanPrompt(),
      { listOpenAssigned } as unknown as TasksService,
      { get: getMember } as unknown as MembersService,
      { now: () => NOW },
    );

    return { client, service };
  }

  const toolOutputs = (client: FakeLlmClient, callIndex: number) =>
    (client.calls[callIndex]?.input ?? []).flatMap((entry) => (entry.type === "tool-result" ? [entry.output] : []));

  describe("a plan (AC-BE-01, AC-BE-02, AC-BE-03)", () => {
    it("reads the named member's tasks, returns the order and the blocked section with the trace", async () => {
      const { client, service } = setup([toolReply(LIST_TASKS_TOOL_NAME, { page: 1 }), planReply([2, 1], [3])]);

      const result = await service.plan({ memberId: MEMBER_ID });

      expect(aiDailyPlanResultSchema.parse(result)).toEqual(result);
      expect(result.plan.status).toBe("planned");
      expect(result.plan.order.map((entry) => entry.reason)).toEqual(["Reason 2", "Reason 1"]);
      expect(result.plan.blocked).toEqual([{ task: expect.objectContaining({ id: id(3) }) as object, note: "Note 3" }]);
      expect(result.trace.steps.map((step) => (step.kind === "tool-call" ? step.tool : step.kind))).toEqual([
        "model-call",
        LIST_TASKS_TOOL_NAME,
        "model-call",
      ]);
      expect(listOpenAssigned).toHaveBeenCalledWith(MEMBER_ID, 100);
      expect(client.calls[0]).toMatchObject({
        model: DAILY_PLAN_MODEL,
        maxOutputTokens: DAILY_PLAN_LIMITS.maxOutputTokens,
      });
      expect(client.calls[0]?.tools.map(({ name }) => name)).toEqual([LIST_TASKS_TOOL_NAME, GET_TASK_TOOL_NAME]);
    });

    it("takes title, status, priority and parent from the saved tasks, never from the model", async () => {
      const subtask = task(2, { parent: { id: id(1), title: "Saved parent" } });
      open = { tasks: [considered[0] as Task, subtask], openCount: 2 };
      const reply = asReply({
        order: [{ taskId: id(2), reason: "R", title: "Model title", status: "done", priority: "low" }, { taskId: id(1), reason: "R" }],
        blocked: [],
      });
      const { service } = setup([reply]);

      const { plan } = await service.plan({ memberId: MEMBER_ID });

      expect(plan.order[0]?.task).toEqual({ id: id(2), title: "Saved title 2", status: "todo", priority: "medium", parent: { id: id(1), title: "Saved parent" } });
      expect(plan.order[1]?.task).toEqual({ id: id(1), title: "First", status: "todo", priority: "high", parent: null });
    });

    it("gives the model only counts the code made: no task text in the input or the instructions", async () => {
      const { client, service } = setup([planReply([1, 2], [3])]);

      await service.plan({ memberId: MEMBER_ID });

      const text = JSON.stringify(client.calls[0]);

      expect(text).not.toContain("Saved title");
      expect(text).not.toContain("Saved description");
      expect(JSON.stringify(client.calls[0]?.input)).toContain("exactly 2 tasks");
    });
  });

  describe("refusals before any model call (AC-BE-04, AC-BE-05)", () => {
    it("answers nothing-to-plan for a member without open tasks, without calling the model", async () => {
      open = { tasks: [], openCount: 0 };
      const { client, service } = setup([planReply([])]);

      const result = await service.plan({ memberId: MEMBER_ID });

      expect(result).toEqual({
        plan: { status: "nothing-to-plan", order: [], blocked: [], openCount: 0, consideredCount: 0 },
        trace: { status: "completed", steps: [] },
      });
      expect(client.calls).toHaveLength(0);
    });

    it("rejects an unknown member with NotFoundError and reads no tasks and calls no model", async () => {
      const { client, service } = setup([planReply([1, 2], [3])]);

      await expect(service.plan({ memberId: id(99) })).rejects.toBeInstanceOf(NotFoundError);

      expect(client.calls).toHaveLength(0);
      expect(listOpenAssigned).not.toHaveBeenCalled();
    });
  });

  describe("the tools read only the considered tasks (AC-BE-07, AC-BE-09, AC-BE-10)", () => {
    it("answers list_tasks with the considered tasks whatever arguments the model sends", async () => {
      const { client, service } = setup([
        toolReply(LIST_TASKS_TOOL_NAME, { page: 1, assigneeId: id(99), status: "done", search: "secret" }),
        planReply([1, 2], [3]),
      ]);

      await service.plan({ memberId: MEMBER_ID });

      const [output] = toolOutputs(client, 1);
      const parsed = JSON.parse(output ?? "null") as { tasks: { id: string }[]; hasMore: boolean };

      expect(parsed.tasks.map(({ id: taskId }) => taskId)).toEqual([id(1), id(2), id(3)]);
      expect(parsed.hasMore).toBe(false);
      expect(listOpenAssigned).toHaveBeenCalledTimes(1);
    });

    it("answers get_task with the detail of a considered task and the fixed text for any other id", async () => {
      const { client, service } = setup([
        { toolCalls: [
          { callId: "a", name: GET_TASK_TOOL_NAME, arguments: JSON.stringify({ taskId: id(1) }) },
          { callId: "b", name: GET_TASK_TOOL_NAME, arguments: JSON.stringify({ taskId: id(99) }) },
        ] },
        planReply([1, 2], [3]),
      ]);

      await service.plan({ memberId: MEMBER_ID });

      const [detail, unavailable] = toolOutputs(client, 1);

      expect(JSON.parse(detail ?? "null")).toEqual({
        task: { id: id(1), title: "First", description: "Saved description 1", parentTitle: null, ...computeSignals(considered[0] as Task, NOW) },
      });
      expect(unavailable).toBe(JSON.stringify(GET_TASK_UNAVAILABLE_MESSAGE));
    });

    it("gives both tools the same signals for a task, from one clock reading", async () => {
      const { client, service } = setup([
        { toolCalls: [
          { callId: "a", name: LIST_TASKS_TOOL_NAME, arguments: "{}" },
          { callId: "b", name: GET_TASK_TOOL_NAME, arguments: JSON.stringify({ taskId: id(1) }) },
        ] },
        planReply([1, 2], [3]),
      ]);

      await service.plan({ memberId: MEMBER_ID });

      const [listedOutput, detailOutput] = toolOutputs(client, 1);
      const listed = (JSON.parse(listedOutput ?? "null") as { tasks: object[] }).tasks[0];
      const detail = (JSON.parse(detailOutput ?? "null") as { task: object }).task;
      const expected = computeSignals(considered[0] as Task, NOW);

      expect(listed).toMatchObject(expected);
      expect(detail).toMatchObject(expected);
    });
  });

  describe("the plan rules (AC-BE-11, AC-BE-12, AC-BE-13, AC-BE-14)", () => {
    it("returns 10 of 12 workable tasks in the order and every blocked task, with the counts", async () => {
      const many = [...Array.from({ length: 12 }, (_, index) => task(index + 1)), task(20, { status: "blocked" }), task(21, { status: "blocked" })];
      open = { tasks: many, openCount: 130 };
      const { service } = setup([planReply([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], [20, 21])]);

      const { plan } = await service.plan({ memberId: MEMBER_ID });

      expect(plan.order).toHaveLength(10);
      expect(plan.blocked.map((entry) => entry.task.id)).toEqual([id(20), id(21)]);
      expect(plan.openCount).toBe(130);
      expect(plan.consideredCount).toBe(14);
    });

    it("carries equal counts when the person has at most 100 open tasks", async () => {
      const { service } = setup([planReply([1, 2], [3])]);

      const { plan } = await service.plan({ memberId: MEMBER_ID });

      expect([plan.openCount, plan.consideredCount]).toEqual([3, 3]);
    });

    it.each([
      ["an id of a task that is not considered", planReply([1, 99], [3])],
      ["an id listed twice", planReply([1, 1], [3])],
      ["a blocked task in the order", planReply([1, 3], [3])],
      ["a workable task in the blocked section", planReply([1, 2], [3, 2])],
      ["a missing blocked task", planReply([1, 2], [])],
      ["an order of the wrong length", planReply([1], [3])],
      ["an empty reason", asReply({ order: [{ taskId: id(1), reason: "  " }, { taskId: id(2), reason: "r" }], blocked: [{ taskId: id(3), note: "n" }] })],
      ["a note over 300 characters", asReply({ order: [{ taskId: id(1), reason: "r" }, { taskId: id(2), reason: "r" }], blocked: [{ taskId: id(3), note: "n".repeat(301) }] })],
    ])("repairs once and returns the valid plan after %s", async (_name, invalid) => {
      const { client, service } = setup([invalid, planReply([1, 2], [3])]);

      const { plan, trace } = await service.plan({ memberId: MEMBER_ID });

      expect(plan.order).toHaveLength(2);
      expect(client.calls).toHaveLength(2);
      expect(trace.steps[0]).toMatchObject({ kind: "model-call", outcome: "invalid" });
    });

    it("answers InvalidAgentOutputError when the repair is invalid too, and returns no plan", async () => {
      const { client, service } = setup([planReply([1, 99], [3]), planReply([1, 99], [3])]);

      await expect(service.plan({ memberId: MEMBER_ID })).rejects.toBeInstanceOf(InvalidAgentOutputError);

      expect(client.calls).toHaveLength(2);
    });
  });

  describe("failures and limits (AC-BE-15, AC-BE-16)", () => {
    it.each(["network", "auth", "quota", "timeout"] as const)("answers AiUnavailableError on a provider failure (%s)", async (failure) => {
      const { service } = setup([{ failure }]);

      await expect(service.plan({ memberId: MEMBER_ID })).rejects.toBeInstanceOf(AiUnavailableError);
    });

    it("repairs an answer cut by the output limit", async () => {
      const { client, service } = setup([{ ...planReply([1, 2], [3]), truncated: true }, planReply([1, 2], [3])]);

      await service.plan({ memberId: MEMBER_ID });

      expect(client.calls).toHaveLength(2);
    });

    it("allows 6 model calls inside 90 s", () => {
      expect(DAILY_PLAN_LIMITS).toMatchObject({ maxSteps: 6, overallTimeoutMs: 90_000, maxOutputTokens: 16_000 });
    });

    it("ends on the step limit with InvalidAgentOutputError (502) and makes no 7th call", async () => {
      const { client, service } = setup(() => toolReply(LIST_TASKS_TOOL_NAME));

      await expect(service.plan({ memberId: MEMBER_ID })).rejects.toBeInstanceOf(InvalidAgentOutputError);

      expect(client.calls).toHaveLength(6);
    });

    it("ends on the time limit with AiUnavailableError (503) and makes no further call", async () => {
      const slowTool = { ...toolReply(LIST_TASKS_TOOL_NAME), delayMs: 29_000 };
      const { client, service } = setup(() => slowTool);

      const outcome = service.plan({ memberId: MEMBER_ID }).catch((error: unknown) => error);
      await vi.advanceTimersByTimeAsync(120_000);

      expect(await outcome).toBeInstanceOf(AiUnavailableError);

      const callsAtLimit = client.calls.length;
      await vi.advanceTimersByTimeAsync(120_000);

      expect(client.calls).toHaveLength(callsAtLimit);
      expect(callsAtLimit).toBeLessThan(6);
    });
  });
});
