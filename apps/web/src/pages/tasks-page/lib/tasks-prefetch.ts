import { type DehydratedState, dehydrate, QueryClient } from "@tanstack/react-query";

import { type TaskListOptions, TaskListQuery } from "../../../entities/task";
import { callApi } from "../../../shared/api";

// Loads the first render's page of the list on the server into a per-request cache under the key `useTasks` reads, so
// the browser asks for nothing on load. Without a member (the gate asks who the user is) or on a failure the cache is
// left empty and the client asks (and shows its retry).
export class TasksPrefetch {
  static async run(options: TaskListOptions, viewerId: string | undefined): Promise<DehydratedState> {
    const queryClient = new QueryClient();

    if (viewerId !== undefined) {
      const input = TaskListQuery.toInput(options, viewerId);
      const result = await callApi((client) => client.tasks.list(input));

      if (result.ok) queryClient.setQueryData(TaskListQuery.key(options, viewerId), result.data);
    }

    return dehydrate(queryClient);
  }
}
