import { describe, expect, it } from "vitest";

import { TASK_PERIODS } from "../config/task.periods";
import { TaskPeriods } from "./task-period";

const NOW = new Date("2026-11-30T15:45:10.123Z");

describe("TaskPeriods", () => {
  it.each(TASK_PERIODS)("reads the period %s as it is", (period) => {
    expect(TaskPeriods.read(period)).toBe(period);
  });

  it.each([undefined, null, "", "14", "30d", "ALL", "week"])("reads %j as the default 30 days", (value) => {
    expect(TaskPeriods.read(value)).toBe("30");
  });

  it.each([
    ["7", "2026-11-23T00:00:00.000Z"],
    ["30", "2026-10-31T00:00:00.000Z"],
    ["90", "2026-09-01T00:00:00.000Z"],
  ] as const)("starts the last %s days at the start of that UTC day", (period, createdFrom) => {
    expect(TaskPeriods.createdFrom(period, NOW)).toBe(createdFrom);
  });

  it("has no start for all", () => {
    expect(TaskPeriods.createdFrom("all", NOW)).toBeUndefined();
  });

  it("gives one start to every moment of a day, and the next to the next day", () => {
    const early = new Date("2026-11-30T00:00:00.000Z");
    const late = new Date("2026-11-30T23:59:59.999Z");
    const next = new Date("2026-12-01T00:00:00.000Z");

    expect(TaskPeriods.createdFrom("30", early)).toBe(TaskPeriods.createdFrom("30", late));
    expect(TaskPeriods.createdFrom("30", next)).not.toBe(TaskPeriods.createdFrom("30", late));
  });
});
