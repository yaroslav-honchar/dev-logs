import {
  TASK_MAX_DESCRIPTION_LENGTH,
  TASK_MAX_TITLE_LENGTH,
  taskSubtasksCreateInputSchema,
} from "@packages/contract";
import { describe, expect, it } from "vitest";

const TASK_ID = "0198f2f0-4b5a-7c3e-8f10-2a6b9d4e1c77";

const item = (title = "Write the report", description = "Collect the numbers") => ({ title, description });
const parse = (items: unknown, id: unknown = TASK_ID) =>
  taskSubtasksCreateInputSchema.safeParse({ params: { id }, body: { items } });
const failedPaths = (items: unknown, id?: unknown) => {
  const result = parse(items, id);
  return result.success ? [] : result.error.issues.map((issue) => issue.path);
};

describe("taskSubtasksCreateInputSchema", () => {
  it("accepts 1 and 8 items and refuses 0 and 9", () => {
    const items = (count: number) => Array.from({ length: count }, () => item());
    expect([0, 1, 8, 9].map((count) => parse(items(count)).success)).toEqual([false, true, true, false]);
    expect(failedPaths(items(0))).toEqual([["body", "items"]]);
  });

  it("keeps the order and trims the title only", () => {
    const result = parse([item("  First  ", " keep "), item("Second", "")]);
    expect(result.data?.body.items).toEqual([
      { title: "First", description: " keep " },
      { title: "Second", description: "" },
    ]);
  });

  it("checks the title limits and names the item and field", () => {
    expect(parse([item("a".repeat(TASK_MAX_TITLE_LENGTH))]).success).toBe(true);
    expect(failedPaths([item(), item("a".repeat(TASK_MAX_TITLE_LENGTH + 1))])).toEqual([["body", "items", 1, "title"]]);
    expect(failedPaths([item("")])).toEqual([["body", "items", 0, "title"]]);
    expect(failedPaths([item("   ")])).toEqual([["body", "items", 0, "title"]]);
  });

  it("checks the description limits; an empty one is accepted", () => {
    expect(parse([item("t", "")]).success).toBe(true);
    expect(parse([item("t", "d".repeat(TASK_MAX_DESCRIPTION_LENGTH))]).success).toBe(true);
    expect(failedPaths([item("t", "d".repeat(TASK_MAX_DESCRIPTION_LENGTH + 1))])).toEqual([
      ["body", "items", 0, "description"],
    ]);
  });

  it("refuses values that are not text", () => {
    expect(failedPaths([{ title: 5, description: "d" }])).toEqual([["body", "items", 0, "title"]]);
    expect(failedPaths([{ title: "t", description: null }])).toEqual([["body", "items", 0, "description"]]);
    expect(failedPaths([{ title: "t" }])).toEqual([["body", "items", 0, "description"]]);
  });

  it("strips status, priority, assignee, estimate and parent from an item", () => {
    const extra = { ...item(), status: "done", priority: "high", assigneeId: TASK_ID, estimateMinutes: 5, parentId: TASK_ID };
    expect(parse([extra]).data?.body.items).toEqual([item()]);
  });

  it("takes the parent only from the path and validates it", () => {
    expect(parse([item()]).data?.params).toEqual({ id: TASK_ID });
    expect(failedPaths([item()], "nope")).toEqual([["params", "id"]]);
  });
});
