import { taskPageSchema, taskSchema } from "@packages/contract";
import { type DehydratedState, dehydrate, QueryClient } from "@tanstack/react-query";

import { TaskModalAddress, TaskSubtasksQuery, taskKeys } from "../../../entities/task";
import { callApi } from "../../../shared/api";

// When the address carries a task id, loads the task and its subtasks on the server into a per-request cache under the
// keys the modal reads, so a shared link needs no second round trip after the page. A task the API does not know or
// any other failure leaves the cache empty: the modal asks and shows "not found" or its retry.
export class TaskModalPrefetch {
  static async run(params: URLSearchParams): Promise<DehydratedState> {
    const queryClient = new QueryClient();
    const state = TaskModalAddress.read(params);

    if (state.kind === "open") {
      const { id } = state;
      const [task, subtasks] = await Promise.all([
        callApi(async (client) => taskSchema.parse(await client.tasks.get({ params: { id } }))),
        callApi(async (client) => taskPageSchema.parse(await client.tasks.list(TaskSubtasksQuery.toInput(id)))),
      ]);

      if (task.ok) queryClient.setQueryData(taskKeys.detail(id), task.data);
      if (subtasks.ok) queryClient.setQueryData(TaskSubtasksQuery.key(id), subtasks.data);
    }

    return dehydrate(queryClient);
  }
}
