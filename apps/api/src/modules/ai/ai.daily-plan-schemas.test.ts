import type { AiDailyPlan, AiDailyPlanInput, AiDailyPlanResult, AiDailyPlanStatus } from "@packages/contract";

import {
  AI_DAILY_PLAN_MAX_CONSIDERED_TASKS,
  AI_DAILY_PLAN_MAX_ORDER_ITEMS,
  AI_DAILY_PLAN_MAX_TEXT_LENGTH,
  aiDailyPlanInputSchema,
  aiDailyPlanResultSchema,
} from "@packages/contract";
import { describe, expect, it } from "vitest";

const TRACE = { status: "completed", steps: [] };
const MEMBER_ID = "0198f2f0-4b5a-7c3e-8f10-2a6b9d4e1c77";
const TASK_ID = "0198f2f0-4b5a-7c3e-8f10-2a6b9d4e1c78";

const task = (parent: { id: string; title: string } | null = null) => ({
  id: TASK_ID,
  title: "Write the report",
  status: "todo",
  priority: "high",
  parent,
});
const orderItem = (reason = "High priority") => ({ task: task(), reason });
const blockedItem = (note = "Ask DevOps for access") => ({ task: { ...task(), status: "blocked" }, note });

const plan = (overrides: Record<string, unknown> = {}) => ({
  status: "planned",
  order: [orderItem()],
  blocked: [blockedItem()],
  openCount: 2,
  consideredCount: 2,
  ...overrides,
});
const parse = (value: unknown) => aiDailyPlanResultSchema.safeParse({ plan: value, trace: TRACE });
const isAccepted = (value: unknown) => parse(value).success;

describe("aiDailyPlanInputSchema", () => {
  it("takes only the member id and strips other keys", () => {
    expect(aiDailyPlanInputSchema.parse({ memberId: MEMBER_ID, tasks: [] })).toEqual({ memberId: MEMBER_ID });
  });

  it("rejects a missing or malformed member id, naming the field", () => {
    for (const value of [{}, { memberId: "nope" }, { memberId: 5 }, { memberId: null }]) {
      const result = aiDailyPlanInputSchema.safeParse(value);
      expect(result.success ? [] : result.error.issues.map((issue) => issue.path[0])).toEqual(["memberId"]);
    }
  });
});

describe("aiDailyPlanResultSchema", () => {
  it("accepts a planned plan with the trace and keeps the saved task fields", () => {
    const subtask = task({ id: TASK_ID, title: "Parent" });
    const result = parse(plan({ order: [{ task: subtask, reason: "Subtask" }] }));

    expect(result.success && result.data.plan.order[0]?.task).toEqual(subtask);
  });

  it("accepts the nothing-to-plan state with empty lists and zero counts", () => {
    const empty = { status: "nothing-to-plan", order: [], blocked: [], openCount: 0, consideredCount: 0 };
    expect(isAccepted(plan(empty))).toBe(true);
  });

  it("refuses a status that contradicts the plan", () => {
    const empty = { order: [], blocked: [], openCount: 0, consideredCount: 0 };
    expect(isAccepted(plan({ status: "nothing-to-plan" }))).toBe(false);
    expect(isAccepted(plan({ status: "nothing-to-plan", ...empty, openCount: 3 }))).toBe(false);
    expect(isAccepted(plan({ status: "planned", ...empty }))).toBe(false);
    expect(isAccepted(plan({ consideredCount: 3, openCount: 2 }))).toBe(false);
  });

  it("rejects an unknown status and a missing trace", () => {
    expect(isAccepted(plan({ status: "other" }))).toBe(false);
    expect(aiDailyPlanResultSchema.safeParse({ plan: plan() }).success).toBe(false);
  });

  it("limits the order to 10 entries (0, 10 valid; 11 not)", () => {
    const max = AI_DAILY_PLAN_MAX_ORDER_ITEMS;
    for (const [count, accepted] of [[0, true], [max, true], [max + 1, false]] as const) {
      expect(isAccepted(plan({ order: Array.from({ length: count }, () => orderItem()) }))).toBe(accepted);
    }
  });

  it("limits the blocked section to the considered maximum", () => {
    const blocked = (count: number) => Array.from({ length: count }, () => blockedItem());
    expect(isAccepted(plan({ blocked: blocked(AI_DAILY_PLAN_MAX_CONSIDERED_TASKS) }))).toBe(true);
    expect(isAccepted(plan({ blocked: blocked(AI_DAILY_PLAN_MAX_CONSIDERED_TASKS + 1) }))).toBe(false);
  });

  it("limits a reason and a note to 1..300 characters after trimming", () => {
    const cases = [
      ["", false],
      ["   ", false],
      ["a", true],
      ["a".repeat(AI_DAILY_PLAN_MAX_TEXT_LENGTH), true],
      [`  ${"a".repeat(AI_DAILY_PLAN_MAX_TEXT_LENGTH)}  `, true],
      ["a".repeat(AI_DAILY_PLAN_MAX_TEXT_LENGTH + 1), false],
    ] as const;
    for (const [text, accepted] of cases) {
      expect(isAccepted(plan({ order: [orderItem(text)] }))).toBe(accepted);
      expect(isAccepted(plan({ blocked: [blockedItem(text)] }))).toBe(accepted);
    }
  });

  it("limits the considered count to 100 and refuses negative or fractional counts", () => {
    expect(isAccepted(plan({ openCount: 130, consideredCount: 100 }))).toBe(true);
    expect(isAccepted(plan({ openCount: 130, consideredCount: 101 }))).toBe(false);
    expect(isAccepted(plan({ openCount: -1 }))).toBe(false);
    expect(isAccepted(plan({ openCount: 1.5 }))).toBe(false);
  });

  it("refuses an entry task with a bad id, status or priority", () => {
    for (const bad of [{ id: "x" }, { status: "other" }, { priority: "urgent" }]) {
      expect(isAccepted(plan({ order: [{ task: { ...task(), ...bad }, reason: "r" }] }))).toBe(false);
    }
  });

  it("exports the plan types", () => {
    const status: AiDailyPlanStatus = "nothing-to-plan";
    const input: AiDailyPlanInput = { memberId: MEMBER_ID };
    const value: AiDailyPlan = { status, order: [], blocked: [], openCount: 0, consideredCount: 0 };
    const result: AiDailyPlanResult = { plan: value, trace: { status: "completed", steps: [] } };

    expect(aiDailyPlanResultSchema.parse(result)).toEqual(result);
    expect(input.memberId).toBe(MEMBER_ID);
  });
});
