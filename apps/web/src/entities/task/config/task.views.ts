// The two views of the tasks; the board is the default and leaves nothing in the address, the list is `view=list`.
export const TASK_VIEWS = ["board", "list"] as const;

export type TaskView = (typeof TASK_VIEWS)[number];

export const TASK_VIEW_DEFAULT: TaskView = "board";

export const TASK_VIEW_PARAM = "view";

export const TASK_VIEW_LABELS = {
  board: "Board",
  list: "List",
} as const satisfies Record<TaskView, string>;
