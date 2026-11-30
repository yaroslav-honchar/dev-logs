import type { PaginationSortOrder, TaskPriority, TaskSortKey, TaskStatus } from "@packages/contract";

export const TASK_STATUS_LABELS = {
  "todo": "To do",
  "in-progress": "In progress",
  "done": "Done",
} as const satisfies Record<TaskStatus, string>;

export const TASK_PRIORITY_LABELS = {
  low: "Low priority",
  medium: "Medium priority",
  high: "High priority",
} as const satisfies Record<TaskPriority, string>;

export interface TaskSortChoice {
  readonly sortKey: TaskSortKey;
  readonly sortOrder: PaginationSortOrder;
  readonly label: string;
}

export const TASK_SORT_CHOICES: readonly TaskSortChoice[] = [
  { sortKey: "createdAt", sortOrder: "desc", label: "Newest first" },
  { sortKey: "createdAt", sortOrder: "asc", label: "Oldest first" },
  { sortKey: "priority", sortOrder: "desc", label: "Highest priority first" },
  { sortKey: "priority", sortOrder: "asc", label: "Lowest priority first" },
];
