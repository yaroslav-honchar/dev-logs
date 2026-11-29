import type { Task, TaskListInput } from "@packages/contract";

export type NewTask = Omit<Task, "subtaskCount">;

// Fields left undefined are not changed; `assigneeId: null` removes the assignee.
export type TaskChanges = Partial<Pick<Task, "title" | "description" | "status" | "priority" | "assigneeId">>
  & Pick<Task, "updatedAt">;

export type TasksListQuery = TaskListInput;

export interface TasksListResult {
  items: Task[];
  itemCount: number;
}
