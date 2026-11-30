import { TASK_STATUS_ORDER, type TaskListOptions, useTaskColumn } from "../../../entities/task";

// The four columns in the order of `TASK_STATUS_ORDER`, one request each: the board never asks per card. Written out
// because hooks cannot run in a loop; `task.statuses.test.ts` pins the order's length to these four.
export const useTaskBoard = (options: TaskListOptions, viewerId: string) => {
  const [first, second, third, fourth] = TASK_STATUS_ORDER;
  const firstColumn = useTaskColumn(options, first, viewerId);
  const secondColumn = useTaskColumn(options, second, viewerId);
  const thirdColumn = useTaskColumn(options, third, viewerId);
  const fourthColumn = useTaskColumn(options, fourth, viewerId);

  return [
    { status: first, query: firstColumn },
    { status: second, query: secondColumn },
    { status: third, query: thirdColumn },
    { status: fourth, query: fourthColumn },
  ] as const;
};
