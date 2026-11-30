import { hashKey, type QueryClient } from "@tanstack/react-query";

import type { BffResult } from "../../../shared/bff";

import { TaskSubtasksQuery, taskKeys } from "../../../entities/task";

// The lists refresh at once, except the deleted task's own subtasks. The task's own screen is only marked stale, not
// refetched: it is about to be left, and asking for a task that was just deleted would flash "not found". A refused
// delete refreshes nothing.
export class TaskDeleteRefresh {
  static async after(queryClient: QueryClient, result: BffResult<unknown>, deletedId: string): Promise<void> {
    if (!result.ok) return;
    const deletedSubtasks = hashKey(TaskSubtasksQuery.key(deletedId));

    void queryClient.invalidateQueries({ queryKey: taskKeys.details(), refetchType: "none" });
    await queryClient.invalidateQueries({
      queryKey: taskKeys.lists(),
      predicate: (query) => hashKey(query.queryKey) !== deletedSubtasks,
    });
  }
}
