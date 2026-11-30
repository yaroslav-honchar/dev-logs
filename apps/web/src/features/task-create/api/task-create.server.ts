import "server-only";
import type { TaskCreateInput } from "@packages/contract";
import type { ApiClient } from "@packages/contract/client";

import { taskSchema } from "@packages/contract";
import { isDefinedError, safe } from "@packages/contract/client";

import type { TaskCreateReply } from "../model/task-create-reply";

export class TaskCreateReplies {
  // A subtask under a subtask is an answer, not a failure; so is a created task the web server cannot read, which must
  // not look like "nothing was saved". Anything else is thrown for `callApi` to map.
  static async request(client: ApiClient, input: TaskCreateInput): Promise<TaskCreateReply> {
    const { data, error } = await safe(client.tasks.create(input));

    if (error === null) {
      const task = taskSchema.safeParse(data);

      return task.success ? { kind: "created", task: task.data } : { kind: "unreadable" };
    }

    if (isDefinedError(error) && error.code === "SUBTASK_DEPTH") return { kind: "too-deep" };
    throw error;
  }
}
