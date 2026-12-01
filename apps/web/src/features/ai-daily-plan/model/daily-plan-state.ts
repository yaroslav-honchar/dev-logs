import type { AiDailyPlan } from "@packages/contract";

import type { DailyPlanFailure } from "../lib/daily-plan-outcome";

import { DAILY_PLAN_LOADING_ANNOUNCEMENT } from "../config/daily-plan.constants";
import { DailyPlans } from "../lib/daily-plan-counts";
import { DailyPlanOutcomes } from "../lib/daily-plan-outcome";

// idle = nothing loading, no plan, no failure. A failure never clears a shown plan: it stays until the new one arrives.
export type DailyPlanState = {
  readonly isLoading: boolean;
  // How many plans arrived in this session; the UI moves focus to the plan's heading when it grows.
  readonly arrivedCount: number;
  readonly plan: AiDailyPlan | null;
  readonly problem: DailyPlanFailure | null;
};

export class DailyPlanStates {
  static readonly idle: DailyPlanState = { isLoading: false, arrivedCount: 0, plan: null, problem: null };

  // What the always-mounted live region says: the failure, the wait, or the arrival of the plan.
  static announcement(state: DailyPlanState): string {
    if (state.problem !== null) return DailyPlanOutcomes.message(state.problem);
    if (state.isLoading) return DAILY_PLAN_LOADING_ANNOUNCEMENT;
    return state.plan === null || state.arrivedCount === 0 ? "" : DailyPlans.announcement(state.plan);
  }
}
