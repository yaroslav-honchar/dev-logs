import type { AiDailyPlan } from "@packages/contract";

import type { BffResult } from "../../../shared/bff";

import { DAILY_PLAN_FAILURE_MESSAGES } from "../config/daily-plan.constants";

// What the API itself answered to the plan request. The trace is not passed on: the person does not see it.
export type DailyPlanReply =
  | { readonly kind: "plan"; readonly plan: AiDailyPlan }
  | { readonly kind: "unavailable" }
  | { readonly kind: "invalid-output" }
  | { readonly kind: "failed" };

// What the web server tells the browser: the reply, or a failure met before or around the API call.
export type DailyPlanOutcome =
  | DailyPlanReply
  | { readonly kind: "not-found" }
  | { readonly kind: "rate-limited" }
  | { readonly kind: "validation" };

export type DailyPlanFailure = Exclude<DailyPlanOutcome["kind"], "plan">;

// Every outcome is chosen by the error `code` only, never by a message; a code not listed is the generic failure.
export class DailyPlanOutcomes {
  static readonly failed: DailyPlanOutcome = { kind: "failed" };

  static fromResult(result: BffResult<DailyPlanReply>): DailyPlanOutcome {
    if (result.ok) return result.data;
    if (result.error.code === "NOT_FOUND") return { kind: "not-found" };
    if (result.error.code === "TOO_MANY_REQUESTS") return { kind: "rate-limited" };
    if (result.error.code === "BAD_REQUEST") return { kind: "validation" };
    return DailyPlanOutcomes.failed;
  }

  static message(failure: DailyPlanFailure): string {
    return DAILY_PLAN_FAILURE_MESSAGES[failure];
  }
}
