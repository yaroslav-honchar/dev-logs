import type { AiTaskDecompositionOutcome } from "@packages/contract";

import type {
  TaskDecomposeFailure,
  TaskSubtasksCreateFailure,
} from "../lib/task-decompose-outcome";
import type { TaskDecomposeItem } from "../lib/task-decompose-proposals";

import {
  TASK_DECOMPOSE_ACCEPTING_ANNOUNCEMENT,
  TASK_DECOMPOSE_LOADING_ANNOUNCEMENT,
  TASK_DECOMPOSE_NEEDS_DETAIL_ANNOUNCEMENT,
  TASK_DECOMPOSE_NOT_WORTH_ANNOUNCEMENT,
  TASK_DECOMPOSE_PROPOSALS_ANNOUNCEMENT,
} from "../config/task-decompose.constants";
import { TaskDecomposeOutcomes, TaskSubtasksCreateOutcomes } from "../lib/task-decompose-outcome";
import { TaskDecomposeItems } from "../lib/task-decompose-proposals";

// What the modal shows of the last answer: nothing, one of the three outcomes, or the editable proposal list.
export type TaskDecomposeResult =
  | { readonly kind: "none" }
  | { readonly kind: "not-worth-splitting"; readonly reason: string }
  | { readonly kind: "needs-detail"; readonly missingPoints: readonly string[] }
  | { readonly kind: "proposals"; readonly items: readonly TaskDecomposeItem[] };

// A failure never clears a shown result: a list with its edits stays, so the person can try again.
export type TaskDecomposeProblem =
  | { readonly source: "decompose"; readonly failure: TaskDecomposeFailure }
  | { readonly source: "accept"; readonly failure: TaskSubtasksCreateFailure };

// idle = nothing loading, no result, no problem. A request in flight is `isLoading` (decompose) or `isAccepting`.
export type TaskDecomposeState = {
  readonly isLoading: boolean;
  readonly isAccepting: boolean;
  // How many times a create succeeded in this session; the UI moves focus when it grows.
  readonly createdCount: number;
  readonly result: TaskDecomposeResult;
  readonly problem: TaskDecomposeProblem | null;
};

export class TaskDecomposeStates {
  static readonly noResult: TaskDecomposeResult = { kind: "none" };
  static readonly idle: TaskDecomposeState = {
    isLoading: false,
    isAccepting: false,
    createdCount: 0,
    result: TaskDecomposeStates.noResult,
    problem: null,
  };

  static isBusy(state: TaskDecomposeState): boolean {
    return state.isLoading || state.isAccepting;
  }

  static canDecompose(state: TaskDecomposeState): boolean {
    return !TaskDecomposeStates.isBusy(state);
  }

  static canAccept(state: TaskDecomposeState): boolean {
    return (
      !TaskDecomposeStates.isBusy(state)
      && state.result.kind === "proposals"
      && TaskDecomposeItems.canAccept(state.result.items)
    );
  }

  static resultOf(outcome: AiTaskDecompositionOutcome, nextKey: () => string): TaskDecomposeResult {
    if (outcome.kind === "not-worth-splitting") return { kind: outcome.kind, reason: outcome.reason };
    if (outcome.kind === "needs-detail") return { kind: outcome.kind, missingPoints: outcome.missingPoints };
    return { kind: "proposals", items: TaskDecomposeItems.fromProposals(outcome.proposals, nextKey) };
  }

  // The visible failure message, in the feature's own words.
  static problemMessage(problem: TaskDecomposeProblem): string {
    return problem.source === "decompose"
      ? TaskDecomposeOutcomes.message(problem.failure)
      : TaskSubtasksCreateOutcomes.message(problem.failure);
  }

  // What the live region says: the request in flight, the failure, or the arrival of an outcome.
  static announcement(state: TaskDecomposeState): string {
    if (state.isLoading) return TASK_DECOMPOSE_LOADING_ANNOUNCEMENT;
    if (state.isAccepting) return TASK_DECOMPOSE_ACCEPTING_ANNOUNCEMENT;
    if (state.problem !== null) return TaskDecomposeStates.problemMessage(state.problem);
    if (state.result.kind === "not-worth-splitting") return TASK_DECOMPOSE_NOT_WORTH_ANNOUNCEMENT;
    if (state.result.kind === "needs-detail") return TASK_DECOMPOSE_NEEDS_DETAIL_ANNOUNCEMENT;
    if (state.result.kind === "proposals") return TASK_DECOMPOSE_PROPOSALS_ANNOUNCEMENT;
    return "";
  }
}
