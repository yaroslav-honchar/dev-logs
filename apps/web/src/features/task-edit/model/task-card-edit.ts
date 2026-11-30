import type { Task, TaskUpdateRequest } from "@packages/contract";

import type { BffResult } from "../../../shared/bff";

import { type TaskChange, TaskChanges, TaskWriteFailures } from "../../../entities/task";
import { TASK_EDIT_NOT_FOUND } from "../config/task-edit.constants";

// One change of a card: the request and the `updatedAt` of the task it was made against.
export type TaskCardAttempt = {
  readonly request: TaskUpdateRequest;
  readonly basedOn: string;
};

// The part of a mutation these rules read.
export type TaskCardOutcome = {
  isPending: boolean;
  isError: boolean;
  data?: BffResult<unknown>;
  variables?: TaskCardAttempt;
};

export type TaskCardNotice = {
  message: string;
  canRetry: boolean;
};

// The rules of a card that changes in place; the component only wires them.
export class TaskCardEdit {
  // A choice made while a change is saved is ignored; one equal to the shown value sends nothing.
  static attempt(task: Task, change: TaskChange, isPending: boolean): TaskCardAttempt | undefined {
    const body = isPending ? undefined : TaskChanges.toBody(task, change);

    return body === undefined ? undefined : { request: { params: { id: task.id }, body }, basedOn: task.updatedAt };
  }

  // "Try again" repeats the very same change.
  static retry(outcome: TaskCardOutcome): TaskCardAttempt | undefined {
    return outcome.isPending ? undefined : outcome.variables;
  }

  // The failure notice shows while the task is as it was when the change was made: once the card's data changes (a
  // refetch brought a new `updatedAt`) it would repeat an outdated change, so it goes. A gone task offers no retry.
  static notice(outcome: TaskCardOutcome, task: Task): TaskCardNotice | undefined {
    if (outcome.isPending || outcome.variables?.basedOn !== task.updatedAt) return undefined;

    const message = TaskWriteFailures.fromMutation(outcome, TASK_EDIT_NOT_FOUND);

    return message === undefined ? undefined : { message, canRetry: !TaskCardEdit.isGone(outcome) };
  }

  static isGone(outcome: Pick<TaskCardOutcome, "data">): boolean {
    return outcome.data?.ok === false && outcome.data.error.code === "NOT_FOUND";
  }
}
