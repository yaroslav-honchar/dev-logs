import type { TaskListInput } from "@packages/contract";

import type { TaskPeriod } from "../config/task.periods";

// The key of a list holds the period, not the date computed from it: the date is the web server's to compute, so the
// server prefetch and the browser share one key.
export type TaskListKeyInput = Omit<TaskListInput, "createdFrom"> & { period?: TaskPeriod };

// A board column's key: the list's input without the page (its pages are the entries of one infinite query).
export type TaskColumnKeyInput = Omit<TaskListKeyInput, "page">;

export const taskKeys = {
  all: ["tasks"] as const,
  lists: () => [...taskKeys.all, "list"] as const,
  list: (input: TaskListKeyInput) => [...taskKeys.lists(), input] as const,
  column: (input: TaskColumnKeyInput) => [...taskKeys.lists(), "column", input] as const,
  details: () => [...taskKeys.all, "detail"] as const,
  detail: (id: string) => [...taskKeys.details(), id] as const,
};
