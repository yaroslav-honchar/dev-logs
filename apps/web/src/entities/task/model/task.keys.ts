import type { TaskListInput } from "@packages/contract";

export const taskKeys = {
  all: ["tasks"] as const,
  lists: () => [...taskKeys.all, "list"] as const,
  list: (input: TaskListInput) => [...taskKeys.lists(), input] as const,
};
