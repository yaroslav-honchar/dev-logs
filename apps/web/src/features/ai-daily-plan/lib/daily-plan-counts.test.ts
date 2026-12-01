import type { AiDailyPlan, AiDailyPlanTask } from "@packages/contract";

import { describe, expect, it } from "vitest";

import { DailyPlans } from "./daily-plan-counts";

const task = (id: string, status: AiDailyPlanTask["status"] = "todo"): AiDailyPlanTask => ({
  id,
  title: `Task ${id}`,
  status,
  priority: "medium",
  parent: null,
});

const plan = (overrides: Partial<AiDailyPlan>): AiDailyPlan => ({
  status: "planned",
  order: [],
  blocked: [],
  openCount: 0,
  consideredCount: 0,
  ...overrides,
});

describe("DailyPlans.notInPlan", () => {
  it("is open minus order minus blocked", () => {
    const shown = plan({
      order: [{ task: task("a"), reason: "r" }, { task: task("b"), reason: "r" }],
      blocked: [{ task: task("c", "blocked"), note: "n" }],
      openCount: 130,
      consideredCount: 100,
    });

    expect(DailyPlans.notInPlan(shown)).toBe(127);
  });

  it("counts workable tasks beyond the order's limit", () => {
    const order = Array.from({ length: 10 }, (_, index) => ({ task: task(`t${index}`), reason: "r" }));

    expect(DailyPlans.notInPlan(plan({ order, openCount: 14, consideredCount: 14 }))).toBe(4);
  });

  it("is zero when every open task is in the plan, and never negative", () => {
    const order = [{ task: task("a"), reason: "r" }];

    expect(DailyPlans.notInPlan(plan({ order, openCount: 1, consideredCount: 1 }))).toBe(0);
    expect(DailyPlans.notInPlan(plan({ order, openCount: 0 }))).toBe(0);
  });
});

describe("DailyPlans.notInPlanText", () => {
  it("says nothing when no task is left out", () => {
    expect(DailyPlans.notInPlanText(plan({ order: [{ task: task("a"), reason: "r" }], openCount: 1, consideredCount: 1 }))).toBeUndefined();
  });

  it("says how many open tasks are not in the plan, in the singular and the plural", () => {
    const order = [{ task: task("a"), reason: "r" }];

    expect(DailyPlans.notInPlanText(plan({ order, openCount: 2, consideredCount: 2 }))).toBe("1 open task is not in this plan.");
    expect(DailyPlans.notInPlanText(plan({ order, openCount: 5, consideredCount: 5 }))).toBe("4 open tasks are not in this plan.");
  });
});

describe("DailyPlans kinds", () => {
  it("tells nothing-to-plan, only-blocked and a normal plan apart", () => {
    const blocked = [{ task: task("c", "blocked"), note: "n" }];

    expect(DailyPlans.isNothingToPlan(plan({ status: "nothing-to-plan" }))).toBe(true);
    expect(DailyPlans.isOnlyBlocked(plan({ blocked, openCount: 1, consideredCount: 1 }))).toBe(true);
    expect(
      DailyPlans.isOnlyBlocked(plan({ order: [{ task: task("a"), reason: "r" }], blocked, openCount: 2, consideredCount: 2 })),
    ).toBe(false);
    expect(DailyPlans.isOnlyBlocked(plan({ status: "nothing-to-plan" }))).toBe(false);
  });

  it("announces the arrival in words", () => {
    const order = [{ task: task("a"), reason: "r" }];

    expect(DailyPlans.announcement(plan({ status: "nothing-to-plan" }))).toBe("No open tasks to plan.");
    expect(DailyPlans.announcement(plan({ order, openCount: 1, consideredCount: 1 }))).toBe("Your plan is ready: 1 task in the plan.");
    expect(
      DailyPlans.announcement(plan({ order, blocked: [{ task: task("c", "blocked"), note: "n" }], openCount: 2, consideredCount: 2 })),
    ).toBe("Your plan is ready: 1 task in the plan, 1 blocked.");
  });
});
