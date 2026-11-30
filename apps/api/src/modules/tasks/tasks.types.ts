import type { Task, TaskListInput } from "@packages/contract";

export type NewTask = Omit<Task, "subtaskCount" | "subtaskDoneCount" | "parent" | "assignee"> & {
  parentId: string | null;
  assigneeId: string | null;
};

// Fields left undefined are not changed; `assigneeId: null` removes the assignee, `estimateMinutes: null` clears
// the estimate.
export type TaskChanges = Partial<
  Pick<NewTask, "title" | "description" | "status" | "priority" | "assigneeId" | "estimateMinutes">
>
& Pick<NewTask, "updatedAt">;

export type TasksListQuery = TaskListInput;

export interface TasksListResult {
  items: Task[];
  itemCount: number;
}
