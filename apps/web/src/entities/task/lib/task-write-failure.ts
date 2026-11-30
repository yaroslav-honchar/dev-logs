import type { BffFailure, BffResult } from "../../../shared/bff";

import { createBffFailure } from "../../../shared/bff";
import { TASK_WRITE_FAILURE_MESSAGES } from "../config/task.labels";

// What a failed create, edit or delete tells the user. `notFound` says which thing is gone for this action; every
// message says that nothing was saved.
export class TaskWriteFailures {
  static message(failure: BffFailure, notFound: string): string {
    switch (failure.code) {
      case "NOT_FOUND": return notFound;
      case "UNAVAILABLE": return TASK_WRITE_FAILURE_MESSAGES.unavailable;
      case "BAD_REQUEST": return TASK_WRITE_FAILURE_MESSAGES.badRequest;
      case "TOO_MANY_REQUESTS": return failure.message;
      case "INTERNAL": return TASK_WRITE_FAILURE_MESSAGES.internal;
    }
  }

  // The message under a form after a save: `undefined` while nothing failed. A Server Action that threw (the web server
  // itself unreachable) reads as an unreachable server.
  static fromMutation(mutation: { data?: BffResult<unknown>; isError: boolean }, notFound: string): string | undefined {
    if (mutation.isError) return TaskWriteFailures.message(createBffFailure("UNAVAILABLE"), notFound);
    return mutation.data?.ok === false ? TaskWriteFailures.message(mutation.data.error, notFound) : undefined;
  }
}
