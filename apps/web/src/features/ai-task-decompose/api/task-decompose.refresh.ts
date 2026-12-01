import type { QueryClient } from "@tanstack/react-query";

import { taskKeys } from "../../../entities/task";
import { type TaskSubtasksCreateOutcome, TaskSubtasksCreateOutcomes } from "../lib/task-decompose-outcome";

// The board, the lists, the task and its subtasks all show tasks, so every task key is refreshed after a create that
// may have stored subtasks. A refused create refreshes nothing, so the screen stays as it is.
export class TaskDecomposeRefresh {
  static after(queryClient: QueryClient, outcome: TaskSubtasksCreateOutcome): Promise<void> | undefined {
    if (!TaskSubtasksCreateOutcomes.mayHaveChanged(outcome)) return undefined;
    return queryClient.invalidateQueries({ queryKey: taskKeys.all });
  }
}
