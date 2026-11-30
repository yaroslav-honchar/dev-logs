import type { PaginationSortOrder, TaskPriority, TaskSortKey, TaskStatus } from "@packages/contract";

import { TASK_MAX_DESCRIPTION_LENGTH, TASK_MAX_TITLE_LENGTH } from "@packages/contract";

export const TASK_STATUS_LABELS = {
  "blocked": "Blocked",
  "todo": "To do",
  "in-progress": "In progress",
  "done": "Done",
} as const satisfies Record<TaskStatus, string>;

export const TASK_PRIORITY_LABELS = {
  low: "Low priority",
  medium: "Medium priority",
  high: "High priority",
} as const satisfies Record<TaskPriority, string>;

// The short word shown next to a priority mark in a row.
export const TASK_PRIORITY_NAMES = {
  low: "Low",
  medium: "Medium",
  high: "High",
} as const satisfies Record<TaskPriority, string>;

export type TaskSortChoice = {
  readonly sortKey: TaskSortKey;
  readonly sortOrder: PaginationSortOrder;
  readonly label: string;
};

export const TASK_SORT_CHOICES: readonly TaskSortChoice[] = [
  { sortKey: "createdAt", sortOrder: "desc", label: "Newest first" },
  { sortKey: "createdAt", sortOrder: "asc", label: "Oldest first" },
  { sortKey: "priority", sortOrder: "desc", label: "Highest priority first" },
  { sortKey: "priority", sortOrder: "asc", label: "Lowest priority first" },
];

export const TASK_HINTS = {
  titleEmpty: "Enter a title.",
  titleTooLong: `The title can have at most ${TASK_MAX_TITLE_LENGTH} characters.`,
  estimateInvalid: "Enter the estimate like 1d 4h, using the units w, d, h and m (1w = 5d, 1d = 8h).",
  descriptionTooLong: `The description can have at most ${TASK_MAX_DESCRIPTION_LENGTH} characters.`,
} as const;

export const TASK_WRITE_FAILURE_MESSAGES = {
  unavailable: "The server could not be reached. Nothing was saved. Try again.",
  badRequest: "The server did not accept these values. Nothing was saved.",
  internal: "Something went wrong. Nothing was saved. Try again.",
} as const;
