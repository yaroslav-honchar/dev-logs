import type { BffResult } from "../../../shared/bff";
import type { TaskCreateReply } from "./task-create-reply";

import { TaskWriteFailures } from "../../../entities/task";
import { TASK_CREATE_TOO_DEEP, TASK_CREATE_UNREADABLE } from "../config/task-create.constants";

// What a create answer means for the screen: saved (close, refresh) or a message under the form.
export class TaskCreateOutcome {
  static isCreated(result: BffResult<TaskCreateReply>): boolean {
    return result.ok && result.data.kind === "created";
  }

  // Whether the shown data may have changed: a saved task, or one whose answer could not be read.
  static mayHaveChanged(result: BffResult<TaskCreateReply>): boolean {
    return result.ok && result.data.kind !== "too-deep";
  }

  static error(
    mutation: { data?: BffResult<TaskCreateReply>; isError: boolean },
    notFound: string,
  ): string | undefined {
    if (mutation.data?.ok === true && mutation.data.data.kind === "too-deep") return TASK_CREATE_TOO_DEEP;
    if (mutation.data?.ok === true && mutation.data.data.kind === "unreadable") return TASK_CREATE_UNREADABLE;
    return TaskWriteFailures.fromMutation(mutation, notFound);
  }
}
