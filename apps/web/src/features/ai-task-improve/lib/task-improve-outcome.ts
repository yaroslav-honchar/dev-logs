import type { AiTaskImprovement } from "@packages/contract";

import type { BffResult } from "../../../shared/bff";

import { TASK_IMPROVE_FAILURE_MESSAGES } from "../config/task-improve.constants";

export type TaskImproveProposal = AiTaskImprovement["proposal"];

// What the API itself answered. The trace is not passed on: the person does not see it.
export type TaskImproveReply =
  | { readonly kind: "proposal"; readonly proposal: TaskImproveProposal }
  | { readonly kind: "unavailable" }
  | { readonly kind: "invalid-output" }
  | { readonly kind: "failed" };

// What the web server tells the browser: the reply, or a failure the web server met before or around the API call.
export type TaskImproveOutcome = TaskImproveReply | { readonly kind: "rate-limited" } | { readonly kind: "validation" };

export type TaskImproveFailure = Exclude<TaskImproveOutcome["kind"], "proposal">;

// Every outcome is chosen by the error `code` only, never by a message; a code not listed is the generic failure.
export class TaskImproveOutcomes {
  static readonly failed: TaskImproveOutcome = { kind: "failed" };

  static fromResult(result: BffResult<TaskImproveReply>): TaskImproveOutcome {
    if (result.ok) return result.data;
    if (result.error.code === "TOO_MANY_REQUESTS") return { kind: "rate-limited" };
    if (result.error.code === "BAD_REQUEST") return { kind: "validation" };
    return TaskImproveOutcomes.failed;
  }

  static message(failure: TaskImproveFailure): string {
    return TASK_IMPROVE_FAILURE_MESSAGES[failure];
  }
}
