import {
  aiTaskDecompositionInputSchema,
  aiTaskDecompositionSchema,
  TASK_MAX_DESCRIPTION_LENGTH,
  TASK_MAX_TITLE_LENGTH,
} from "@packages/contract";
import { describe, expect, it } from "vitest";

const TRACE = { status: "completed", steps: [] };
const TASK_ID = "0198f2f0-4b5a-7c3e-8f10-2a6b9d4e1c77";

const proposal = (title = "Write the report", description = "Collect the numbers") => ({ title, description });
const proposals = (count: number) => Array.from({ length: count }, (_, index) => proposal(`Step ${index}`));

const parse = (outcome: unknown) => aiTaskDecompositionSchema.safeParse({ outcome, trace: TRACE });
const isAccepted = (outcome: unknown) => parse(outcome).success;

describe("aiTaskDecompositionInputSchema", () => {
  it("takes only the task id and strips other keys", () => {
    expect(aiTaskDecompositionInputSchema.parse({ taskId: TASK_ID, title: "text" })).toEqual({ taskId: TASK_ID });
  });

  it("rejects a missing or malformed id, naming the field", () => {
    for (const value of [{}, { taskId: "nope" }, { taskId: 5 }]) {
      const result = aiTaskDecompositionInputSchema.safeParse(value);
      expect(result.success ? [] : result.error.issues.map((issue) => issue.path[0])).toEqual(["taskId"]);
    }
  });
});

describe("aiTaskDecompositionSchema", () => {
  it("accepts each of the three outcomes with the trace", () => {
    expect(isAccepted({ kind: "not-worth-splitting", reason: "It is one step" })).toBe(true);
    expect(isAccepted({ kind: "needs-detail", missingPoints: ["What is the deadline?"] })).toBe(true);
    expect(isAccepted({ kind: "proposals", proposals: proposals(2) })).toBe(true);
  });

  it("rejects an unknown kind and a missing trace", () => {
    expect(isAccepted({ kind: "other", reason: "x" })).toBe(false);
    expect(aiTaskDecompositionSchema.safeParse({ outcome: { kind: "not-worth-splitting", reason: "x" } }).success).toBe(
      false,
    );
  });

  it("limits the reason to 1..500 after trimming", () => {
    const outcome = (reason: string) => ({ kind: "not-worth-splitting", reason });
    expect(isAccepted(outcome("a"))).toBe(true);
    expect(isAccepted(outcome("a".repeat(500)))).toBe(true);
    expect(isAccepted(outcome("a".repeat(501)))).toBe(false);
    expect(isAccepted(outcome(""))).toBe(false);
    expect(isAccepted(outcome("   "))).toBe(false);
  });

  it("limits the missing points to 1..3 of 1..300", () => {
    const outcome = (missingPoints: string[]) => ({ kind: "needs-detail", missingPoints });
    expect(isAccepted(outcome([]))).toBe(false);
    expect(isAccepted(outcome(["a"]))).toBe(true);
    expect(isAccepted(outcome(["a", "b", "c"]))).toBe(true);
    expect(isAccepted(outcome(["a", "b", "c", "d"]))).toBe(false);
    expect(isAccepted(outcome(["a".repeat(300)]))).toBe(true);
    expect(isAccepted(outcome(["a".repeat(301)]))).toBe(false);
    expect(isAccepted(outcome([""]))).toBe(false);
  });

  it("limits the proposals to 2..8", () => {
    const outcome = (count: number) => ({ kind: "proposals", proposals: proposals(count) });
    expect([0, 1, 2, 8, 9].map((count) => isAccepted(outcome(count)))).toEqual([false, false, true, true, false]);
  });

  it("limits a proposal title to 1..200 and a description to 1..5000", () => {
    const outcome = (title: string, description: string) => ({
      kind: "proposals",
      proposals: [proposal(title, description), proposal()],
    });

    expect(isAccepted(outcome("a".repeat(TASK_MAX_TITLE_LENGTH), "d"))).toBe(true);
    expect(isAccepted(outcome("a".repeat(TASK_MAX_TITLE_LENGTH + 1), "d"))).toBe(false);
    expect(isAccepted(outcome("", "d"))).toBe(false);
    expect(isAccepted(outcome("   ", "d"))).toBe(false);
    expect(isAccepted(outcome("t", "d".repeat(TASK_MAX_DESCRIPTION_LENGTH)))).toBe(true);
    expect(isAccepted(outcome("t", "d".repeat(TASK_MAX_DESCRIPTION_LENGTH + 1)))).toBe(false);
    expect(isAccepted(outcome("t", ""))).toBe(false);
    expect(isAccepted(outcome("t", "   "))).toBe(false);
  });

  it("refuses a proposal title with a trailing full stop or a line break", () => {
    const outcome = (title: string) => ({ kind: "proposals", proposals: [proposal(title), proposal()] });
    expect(isAccepted(outcome("Write the report."))).toBe(false);
    expect(isAccepted(outcome("Write the report.  "))).toBe(false);
    expect(isAccepted(outcome("Write\nthe report"))).toBe(false);
    expect(isAccepted(outcome("Write\r\nthe report"))).toBe(false);
    expect(isAccepted(outcome("Write v1.2 report"))).toBe(true);
  });

  it("does not let keys of another kind through the union", () => {
    expect(isAccepted({ kind: "proposals", reason: "It is one step" })).toBe(false);
    expect(isAccepted({ kind: "not-worth-splitting", proposals: proposals(2) })).toBe(false);
    const stripped = parse({ kind: "proposals", proposals: proposals(2), reason: "extra", missingPoints: ["x"] });

    expect(Object.keys(stripped.data?.outcome ?? {}).sort()).toEqual(["kind", "proposals"]);
  });

  it("trims the title and keeps it saveable as a task", () => {
    const result = parse({ kind: "proposals", proposals: [proposal("  Write it  "), proposal()] });
    expect(result.data?.outcome).toMatchObject({ proposals: [{ title: "Write it" }, {}] });
  });
});
