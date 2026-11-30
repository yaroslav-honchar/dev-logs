import { taskPageSchema, taskSchema } from "@packages/contract";
import { type DehydratedState, dehydrate, QueryClient } from "@tanstack/react-query";

import { TaskSubtasksQuery, taskKeys } from "../../../entities/task";
import { callApi } from "../../../shared/api";

export interface TaskPrefetched {
  readonly isMissing: boolean;
  readonly state: DehydratedState;
}

// Loads the task and its subtasks on the server into a per-request cache under the keys the client reads, so the
// first HTML holds the page. A task the API does not know is reported as missing; any other failure leaves the cache
// empty and the client asks (and shows its retry).
export class TaskPrefetch {
  static async run(id: string): Promise<TaskPrefetched> {
    const queryClient = new QueryClient();
    const [task, subtasks] = await Promise.all([
      callApi(async (client) => taskSchema.parse(await client.tasks.get({ params: { id } }))),
      callApi(async (client) => taskPageSchema.parse(await client.tasks.list(TaskSubtasksQuery.toInput(id)))),
    ]);
    if (task.ok) queryClient.setQueryData(taskKeys.detail(id), task.data);
    if (subtasks.ok) queryClient.setQueryData(TaskSubtasksQuery.key(id), subtasks.data);
    return { isMissing: !task.ok && task.error.code === "NOT_FOUND", state: dehydrate(queryClient) };
  }
}
