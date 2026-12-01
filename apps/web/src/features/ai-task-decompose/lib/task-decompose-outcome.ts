import type { AiTaskDecompositionOutcome } from "@packages/contract";

import type { BffResult } from "../../../shared/bff";

import { TASK_DECOMPOSE_FAILURE_MESSAGES, TASK_SUBTASKS_CREATE_FAILURE_MESSAGES } from "../config/task-decompose.constants";

// What the API itself answered to the decompose request. The trace is not passed on: the person does not see it.
export type TaskDecomposeReply =
  | { readonly kind: "outcome"; readonly outcome: AiTaskDecompositionOutcome }
  | { readonly kind: "unavailable" }
  | { readonly kind: "invalid-output" }
  | { readonly kind: "subtask-depth" }
  | { readonly kind: "failed" };

// What the web server tells the browser: the reply, or a failure the web server met before or around the API call.
export type TaskDecomposeOutcome =
  | TaskDecomposeReply
  | { readonly kind: "not-found" }
  | { readonly kind: "rate-limited" }
  | { readonly kind: "validation" };

export type TaskDecomposeFailure = Exclude<TaskDecomposeOutcome["kind"], "outcome">;

// The create request: the subtasks themselves are not passed on, the lists are refetched.
export type TaskSubtasksCreateReply =
  | { readonly kind: "created" }
  | { readonly kind: "subtask-depth" }
  | { readonly kind: "unreadable" };

export type TaskSubtasksCreateOutcome =
  | TaskSubtasksCreateReply
  | { readonly kind: "not-found" }
  | { readonly kind: "rate-limited" }
  | { readonly kind: "validation" }
  | { readonly kind: "failed" };

export type TaskSubtasksCreateFailure = Exclude<TaskSubtasksCreateOutcome["kind"], "created">;

// Every outcome is chosen by the error `code` only, never by a message; a code not listed is the generic failure.
export class TaskDecomposeOutcomes {
  static readonly failed: TaskDecomposeOutcome = { kind: "failed" };

  static fromResult(result: BffResult<TaskDecomposeReply>): TaskDecomposeOutcome {
    if (result.ok) return result.data;
    if (result.error.code === "NOT_FOUND") return { kind: "not-found" };
    if (result.error.code === "TOO_MANY_REQUESTS") return { kind: "rate-limited" };
    if (result.error.code === "BAD_REQUEST") return { kind: "validation" };
    return TaskDecomposeOutcomes.failed;
  }

  static message(failure: TaskDecomposeFailure): string {
    return TASK_DECOMPOSE_FAILURE_MESSAGES[failure];
  }
}

export class TaskSubtasksCreateOutcomes {
  static readonly failed: TaskSubtasksCreateOutcome = { kind: "failed" };

  static fromResult(result: BffResult<TaskSubtasksCreateReply>): TaskSubtasksCreateOutcome {
    if (result.ok) return result.data;
    if (result.error.code === "NOT_FOUND") return { kind: "not-found" };
    if (result.error.code === "TOO_MANY_REQUESTS") return { kind: "rate-limited" };
    if (result.error.code === "BAD_REQUEST") return { kind: "validation" };
    return TaskSubtasksCreateOutcomes.failed;
  }

  // The subtasks may exist on the server after "created" or "unreadable", so both refresh the lists.
  static mayHaveChanged(outcome: TaskSubtasksCreateOutcome): boolean {
    return outcome.kind === "created" || outcome.kind === "unreadable";
  }

  static message(failure: TaskSubtasksCreateFailure): string {
    return TASK_SUBTASKS_CREATE_FAILURE_MESSAGES[failure];
  }
}
