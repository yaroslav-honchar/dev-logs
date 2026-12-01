import "server-only";
import type { TaskSubtasksCreateInput } from "@packages/contract";
import type { ApiClient } from "@packages/contract/client";

import { taskSchema } from "@packages/contract";
import { isDefinedError, safe } from "@packages/contract/client";

import type { TaskSubtasksCreateReply } from "../lib/task-decompose-outcome";

export class TaskSubtasksCreateReplies {
  // A subtask under a subtask is an answer, not a failure; so is a created list the web server cannot read, which must
  // not look like "nothing was saved". Anything else is thrown for `callApi` to map.
  static async request(client: ApiClient, input: TaskSubtasksCreateInput): Promise<TaskSubtasksCreateReply> {
    const { data, error } = await safe(client.tasks.createSubtasks(input));

    if (error === null) return TaskSubtasksCreateReplies.isReadable(data) ? { kind: "created" } : { kind: "unreadable" };
    if (isDefinedError(error) && error.code === "SUBTASK_DEPTH") return { kind: "subtask-depth" };
    throw error;
  }

  private static isReadable(data: unknown): boolean {
    return Array.isArray(data) && data.every((task) => taskSchema.safeParse(task).success);
  }
}
