import type { Task, TaskPage } from "@packages/contract";

import { taskPageSchema, taskSchema } from "@packages/contract";

import { BFF_BASE_PATH, fetchBff } from "../../../shared/bff";
import { type TaskListOptions, TaskListQuery, TaskSubtasksQuery } from "../lib";

export function fetchTaskPage(options: TaskListOptions, signal?: AbortSignal): Promise<TaskPage> {
  return fetchBff(`${BFF_BASE_PATH}/tasks?${TaskListQuery.toQuery(options)}`, (data) => taskPageSchema.parse(data), signal);
}

export function fetchTask(id: string, signal?: AbortSignal): Promise<Task> {
  return fetchBff(`${BFF_BASE_PATH}/tasks/${encodeURIComponent(id)}`, (data) => taskSchema.parse(data), signal);
}

export function fetchSubtasks(parentId: string, signal?: AbortSignal): Promise<TaskPage> {
  return fetchBff(`${BFF_BASE_PATH}/tasks?${TaskSubtasksQuery.toQuery(parentId)}`, (data) => taskPageSchema.parse(data), signal);
}
