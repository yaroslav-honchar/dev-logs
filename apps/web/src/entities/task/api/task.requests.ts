import type { TaskPage } from "@packages/contract";

import { taskPageSchema } from "@packages/contract";

import { BFF_BASE_PATH, fetchBff } from "../../../shared/bff";
import { type TaskListOptions, TaskListQuery } from "../lib";

export function fetchTaskPage(options: TaskListOptions, signal?: AbortSignal): Promise<TaskPage> {
  return fetchBff(`${BFF_BASE_PATH}/tasks?${TaskListQuery.toQuery(options)}`, (data) => taskPageSchema.parse(data), signal);
}
