import type { TaskListInput } from "@packages/contract";

import { PAGINATION_MAX_PER_PAGE, taskListInputSchema } from "@packages/contract";

import { taskKeys } from "../model";

// The subtasks of a task are the list endpoint filtered by parent: one request, oldest first, one page.
export class TaskSubtasksQuery {
  static record(parentId: string): Record<string, string> {
    return { parentId, perPage: String(PAGINATION_MAX_PER_PAGE), sortKey: "createdAt", sortOrder: "asc" };
  }

  static toQuery(parentId: string): string {
    return new URLSearchParams(TaskSubtasksQuery.record(parentId)).toString();
  }

  static toInput(parentId: string): TaskListInput {
    return taskListInputSchema.parse(TaskSubtasksQuery.record(parentId));
  }

  // Said under the list when the one page does not hold every subtask the count promises.
  static truncationNote(shown: number, total: number): string | undefined {
    return total > shown ? `Showing the first ${shown} of ${total} subtasks.` : undefined;
  }

  // The one key of the subtask query: the server prefetch fills it and `useSubtasks` reads it.
  static key(parentId: string) {
    return taskKeys.list(TaskSubtasksQuery.toInput(parentId));
  }
}
