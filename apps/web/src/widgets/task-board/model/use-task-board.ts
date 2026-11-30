import { type TaskListOptions, taskStatusSchema, useTaskColumn } from "../../../entities/task";

// The three columns in their order, one request each: the board never asks per card.
export const useTaskBoard = (options: TaskListOptions, viewerId: string) => {
  const todo = useTaskColumn(options, taskStatusSchema.enum.todo, viewerId);
  const inProgress = useTaskColumn(options, taskStatusSchema.enum["in-progress"], viewerId);
  const done = useTaskColumn(options, taskStatusSchema.enum.done, viewerId);

  return [
    { status: taskStatusSchema.enum.todo, query: todo },
    { status: taskStatusSchema.enum["in-progress"], query: inProgress },
    { status: taskStatusSchema.enum.done, query: done },
  ] as const;
};
