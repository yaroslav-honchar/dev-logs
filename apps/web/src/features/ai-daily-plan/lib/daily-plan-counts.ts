import type { AiDailyPlan } from "@packages/contract";

export class DailyPlans {
  // The person's open tasks that are in neither the order nor the blocked section: those the agent did not consider
  // (more than 100 open) and the workable ones beyond the order's limit.
  static notInPlan(plan: AiDailyPlan): number {
    return Math.max(0, plan.openCount - plan.order.length - plan.blocked.length);
  }

  static isNothingToPlan(plan: AiDailyPlan): boolean {
    return plan.status === "nothing-to-plan";
  }

  static isOnlyBlocked(plan: AiDailyPlan): boolean {
    return plan.status === "planned" && plan.order.length === 0 && plan.blocked.length > 0;
  }

  static notInPlanText(plan: AiDailyPlan): string | undefined {
    const count = DailyPlans.notInPlan(plan);

    if (count === 0) return undefined;
    return `${count} open ${count === 1 ? "task is" : "tasks are"} not in this plan.`;
  }

  // The words a screen reader hears when the plan arrives.
  static announcement(plan: AiDailyPlan): string {
    if (DailyPlans.isNothingToPlan(plan)) return "No open tasks to plan.";
    const tasks = `${plan.order.length} ${plan.order.length === 1 ? "task" : "tasks"} in the plan`;
    const blocked = plan.blocked.length === 0 ? "" : `, ${plan.blocked.length} blocked`;

    return `Your plan is ready: ${tasks}${blocked}.`;
  }
}
