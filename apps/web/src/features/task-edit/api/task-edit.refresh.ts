import type { QueryClient } from "@tanstack/react-query";

import type { BffResult } from "../../../shared/bff";

import { taskKeys } from "../../../entities/task";

// The lists, the task and its parent's subtasks all show the task, so every task key is refreshed after a saved edit.
// A refused edit refreshes nothing.
export class TaskEditRefresh {
  static after(queryClient: QueryClient, result: BffResult<unknown>): Promise<void> | undefined {
    if (result.ok) return queryClient.invalidateQueries({ queryKey: taskKeys.all });
  }
}
