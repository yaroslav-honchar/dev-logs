import type { TaskImproveFailure, TaskImproveOutcome, TaskImproveProposal } from "../lib/task-improve-outcome";

import {
  TASK_IMPROVE_LOADING_ANNOUNCEMENT,
  TASK_IMPROVE_PROPOSAL_ANNOUNCEMENT,
} from "../config/task-improve.constants";
import { TaskImproveOutcomes } from "../lib/task-improve-outcome";

export type TaskImproveState =
  | { readonly kind: "idle" }
  | { readonly kind: "loading" }
  | { readonly kind: "proposal"; readonly proposal: TaskImproveProposal }
  | { readonly kind: "failure"; readonly failure: TaskImproveFailure };

export class TaskImproveStates {
  static readonly idle: TaskImproveState = { kind: "idle" };
  static readonly loading: TaskImproveState = { kind: "loading" };

  static after(outcome: TaskImproveOutcome): TaskImproveState {
    return outcome.kind === "proposal"
      ? { kind: "proposal", proposal: outcome.proposal }
      : { kind: "failure", failure: outcome.kind };
  }

  // What the live region says; a failure is also the visible message.
  static announcement(state: TaskImproveState): string {
    if (state.kind === "loading") return TASK_IMPROVE_LOADING_ANNOUNCEMENT;
    if (state.kind === "proposal") return TASK_IMPROVE_PROPOSAL_ANNOUNCEMENT;
    if (state.kind === "failure") return TaskImproveOutcomes.message(state.failure);
    return "";
  }
}
