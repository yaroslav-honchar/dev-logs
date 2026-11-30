import {
  TASK_MAX_ESTIMATE_MINUTES,
  TASK_MIN_ESTIMATE_MINUTES,
  taskCreateInputSchema,
  taskListInputSchema,
  taskStatusSchema,
  taskUpdateBodySchema,
} from "@packages/contract";
import { describe, expect, it } from "vitest";

const BAD_ESTIMATES = [-1, 0, 1.5, "1d", "60", Number.NaN, TASK_MAX_ESTIMATE_MINUTES + 1, true];

describe("task status in the contract", () => {
  it("lists the four statuses, blocked included", () => {
    expect([...taskStatusSchema.options].sort()).toEqual(["blocked", "done", "in-progress", "todo"]);
  });

  it("accepts blocked on create, update and list filter", () => {
    expect(taskCreateInputSchema.parse({ title: "T", status: "blocked" }).status).toBe("blocked");
    expect(taskUpdateBodySchema.parse({ status: "blocked" }).status).toBe("blocked");
    expect(taskListInputSchema.parse({ status: "blocked" }).status).toBe("blocked");
  });

  it("refuses an unknown status on create, update and list filter", () => {
    expect(taskCreateInputSchema.safeParse({ title: "T", status: "waiting" }).success).toBe(false);
    expect(taskUpdateBodySchema.safeParse({ status: "waiting" }).success).toBe(false);
    expect(taskListInputSchema.safeParse({ status: "waiting" }).success).toBe(false);
  });
});

describe("task estimate in the contract", () => {
  it.each([TASK_MIN_ESTIMATE_MINUTES, 30, 720, TASK_MAX_ESTIMATE_MINUTES])("accepts %d minutes on create and update", (minutes) => {
    expect(taskCreateInputSchema.parse({ title: "T", estimateMinutes: minutes }).estimateMinutes).toBe(minutes);
    expect(taskUpdateBodySchema.parse({ estimateMinutes: minutes }).estimateMinutes).toBe(minutes);
  });

  it("has the bounds 1 and 124800", () => {
    expect([TASK_MIN_ESTIMATE_MINUTES, TASK_MAX_ESTIMATE_MINUTES]).toEqual([1, 124_800]);
  });

  it("treats absent and null as no estimate on create", () => {
    expect(taskCreateInputSchema.parse({ title: "T" }).estimateMinutes).toBeUndefined();
    expect(taskCreateInputSchema.parse({ title: "T", estimateMinutes: null }).estimateMinutes).toBeNull();
  });

  it("lets an update clear the estimate with null, and counts it as a change", () => {
    expect(taskUpdateBodySchema.parse({ estimateMinutes: null }).estimateMinutes).toBeNull();
    expect(taskUpdateBodySchema.safeParse({}).success).toBe(false);
  });

  it.each(BAD_ESTIMATES)("refuses %j on create and update with an issue on estimateMinutes", (estimateMinutes) => {
    for (const result of [
      taskCreateInputSchema.safeParse({ title: "T", estimateMinutes }),
      taskUpdateBodySchema.safeParse({ estimateMinutes }),
    ]) {
      expect(result.success).toBe(false);
      expect(result.error?.issues.map((issue) => issue.path)).toEqual([["estimateMinutes"]]);
    }
  });
});
