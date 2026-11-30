import { type DehydratedState, dehydrate, QueryClient } from "@tanstack/react-query";

import {
  TASK_LIST_FIRST_PAGE,
  TASK_VIEW_DEFAULT,
  TaskBoardQuery,
  type TaskListOptions,
  TaskListQuery,
  taskStatusSchema,
  type TaskView,
} from "../../../entities/task";
import { callApi } from "../../../shared/api";

// Loads the first render's data on the server into a per-request cache under the keys the client reads, so the
// browser asks for nothing on load: one page of the list, or the first page of each of the board's three columns.
// Without a member (the gate asks who the user is) or on a failure the cache is left empty and the client asks (and
// shows its retry).
export class TasksPrefetch {
  static async run(options: TaskListOptions, view: TaskView, viewerId: string | undefined): Promise<DehydratedState> {
    const queryClient = new QueryClient();

    if (viewerId !== undefined) {
      if (view === TASK_VIEW_DEFAULT) await TasksPrefetch.board(queryClient, options, viewerId);
      else await TasksPrefetch.list(queryClient, options, viewerId);
    }

    return dehydrate(queryClient);
  }

  private static async list(queryClient: QueryClient, options: TaskListOptions, viewerId: string) {
    const input = TaskListQuery.toInput(options, viewerId);
    const result = await callApi((client) => client.tasks.list(input));

    if (result.ok) queryClient.setQueryData(TaskListQuery.key(options, viewerId), result.data);
  }

  private static async board(queryClient: QueryClient, options: TaskListOptions, viewerId: string) {
    await Promise.all(taskStatusSchema.options.map(async (status) => {
      const column = TaskBoardQuery.columnOptions(options, status, TASK_LIST_FIRST_PAGE);
      const input = TaskListQuery.toInput(column, viewerId);
      const result = await callApi((client) => client.tasks.list(input));

      if (!result.ok) return;
      queryClient.setQueryData(TaskBoardQuery.key(options, status, viewerId), TaskBoardQuery.firstPage(result.data));
    }));
  }
}
