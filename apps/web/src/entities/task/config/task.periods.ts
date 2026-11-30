// The creation-date period of the list, as it is written in the address (`period=7`); the default is not written.
export const TASK_PERIODS = ["7", "30", "90", "all"] as const;

export type TaskPeriod = (typeof TASK_PERIODS)[number];

export const TASK_PERIOD_DEFAULT: TaskPeriod = "30";

export const TASK_PERIOD_ALL: TaskPeriod = "all";

export const TASK_PERIOD_LABELS = {
  7: "Last 7 days",
  30: "Last 30 days",
  90: "Last 90 days",
  all: "All time",
} as const satisfies Record<TaskPeriod, string>;
