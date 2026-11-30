import type { QueryClient } from "@tanstack/react-query";

import type { BffResult } from "../../../shared/bff";
import type { TaskCreateReply } from "../model/task-create-reply";

import { taskKeys } from "../../../entities/task";
import { TaskCreateOutcome } from "../model/task-create-outcome";

// Only a save that may have created a task changes what is shown: a refused save invalidates nothing, so the screen
// stays as it is.
export class TaskCreateRefresh {
  static after(queryClient: QueryClient, result: BffResult<TaskCreateReply>): Promise<void> | undefined {
    if (TaskCreateOutcome.mayHaveChanged(result)) return queryClient.invalidateQueries({ queryKey: taskKeys.all });
  }
}
