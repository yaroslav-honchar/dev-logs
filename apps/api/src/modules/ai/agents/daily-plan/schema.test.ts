import { AI_DAILY_PLAN_MAX_TEXT_LENGTH } from "@packages/contract";
import { describe, expect, it } from "vitest";

import { createDailyPlanOutputSchema, expectedOrderLength } from "./schema";

const id = (n: number) => `0198f2f0-4b5a-7c3e-8f10-${String(n).padStart(12, "0")}`;
const workable = (n: number) => ({ id: id(n), status: "todo" as const });
const blockedTask = (n: number) => ({ id: id(n), status: "blocked" as const });
const orderOf = (...ns: number[]) => ns.map((n) => ({ taskId: id(n), reason: "Because" }));
const blockedOf = (...ns: number[]) => ns.map((n) => ({ taskId: id(n), note: "Find out" }));

const considered = [workable(1), workable(2), blockedTask(3)];
const parse = (value: unknown, tasks = considered) => createDailyPlanOutputSchema(tasks).safeParse(value);

describe("createDailyPlanOutputSchema", () => {
  it("accepts a plan that follows the rules and trims the texts", () => {
    const result = parse({ order: [{ taskId: id(2), reason: "  Why  " }, ...orderOf(1)], blocked: blockedOf(3) });

    expect(result.success && result.data.order[0]).toEqual({ taskId: id(2), reason: "Why" });
  });

  it("refuses an id that is not among the considered tasks (a made-up id, another member's or a done task)", () => {
    expect(parse({ order: orderOf(1, 9), blocked: blockedOf(3) }).success).toBe(false);
  });

  it("refuses an id listed twice, in one list or in both", () => {
    expect(parse({ order: orderOf(1, 1), blocked: blockedOf(3) }).success).toBe(false);
    expect(parse({ order: orderOf(1, 2), blocked: blockedOf(3, 3) }).success).toBe(false);
    expect(parse({ order: orderOf(1, 2), blocked: [...blockedOf(3), ...blockedOf(1)] }).success).toBe(false);
  });

  it("refuses a blocked task in the order and a workable task in the blocked section", () => {
    expect(parse({ order: orderOf(1, 3), blocked: blockedOf(3) }).success).toBe(false);
    expect(parse({ order: orderOf(1, 2), blocked: blockedOf(3, 2) }).success).toBe(false);
  });

  it("refuses a missing blocked task", () => {
    expect(parse({ order: orderOf(1, 2), blocked: [] }).success).toBe(false);
  });

  it("refuses an order that is too short or too long when there are at most 10 workable tasks", () => {
    expect(parse({ order: orderOf(1), blocked: blockedOf(3) }).success).toBe(false);
    expect(parse({ order: orderOf(1, 2, 3), blocked: blockedOf(3) }).success).toBe(false);
  });

  it("wants exactly 10 in the order when there are more workable tasks, and refuses 9 and 11", () => {
    const many = Array.from({ length: 12 }, (_, index) => workable(index + 1));
    const range = (count: number) => Array.from({ length: count }, (_, index) => index + 1);

    expect(parse({ order: orderOf(...range(10)), blocked: [] }, many).success).toBe(true);
    expect(parse({ order: orderOf(...range(9)), blocked: [] }, many).success).toBe(false);
    expect(parse({ order: orderOf(...range(11)), blocked: [] }, many).success).toBe(false);
  });

  it("accepts an empty order when every considered task is blocked", () => {
    expect(parse({ order: [], blocked: blockedOf(3) }, [blockedTask(3)]).success).toBe(true);
  });

  it("limits a reason and a note to 1..300 characters after trimming", () => {
    const withReason = (reason: string) => ({
      order: [{ taskId: id(1), reason }, ...orderOf(2)],
      blocked: blockedOf(3),
    });
    const withNote = (note: string) => ({ order: orderOf(1, 2), blocked: [{ taskId: id(3), note }] });
    const cases = [["", false], ["   ", false], ["a", true], ["a".repeat(AI_DAILY_PLAN_MAX_TEXT_LENGTH), true], ["a".repeat(AI_DAILY_PLAN_MAX_TEXT_LENGTH + 1), false]] as const;

    for (const [text, isValid] of cases) {
      expect(parse(withReason(text)).success).toBe(isValid);
      expect(parse(withNote(text)).success).toBe(isValid);
    }
  });

  it("keeps the model's issue messages free of the ids it sent", () => {
    const result = parse({ order: orderOf(1, 9), blocked: blockedOf(3) });

    expect(JSON.stringify(result.error?.issues)).not.toContain(id(9));
  });
});

describe("expectedOrderLength", () => {
  it("is the number of workable tasks, at most 10", () => {
    expect(expectedOrderLength(considered)).toBe(2);
    expect(expectedOrderLength(Array.from({ length: 30 }, (_, index) => workable(index)))).toBe(10);
    expect(expectedOrderLength([blockedTask(1)])).toBe(0);
  });
});
