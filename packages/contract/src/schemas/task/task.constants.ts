import { paginationSortOrderSchema } from "../pagination";
import { taskPrioritySchema, taskSortKeySchema, taskStatusSchema } from "./task.fields";

export const TASK_MAX_TITLE_LENGTH = 200;
export const TASK_MAX_DESCRIPTION_LENGTH = 5000;

// Subtasks created by one request: all together or none.
export const TASK_SUBTASKS_CREATE_MIN_ITEMS = 1;
export const TASK_SUBTASKS_CREATE_MAX_ITEMS = 8;

// The estimate is whole minutes: 1 minute up to 52 weeks of 5 days of 8 hours.
export const TASK_MIN_ESTIMATE_MINUTES = 1;
export const TASK_MAX_ESTIMATE_MINUTES = 124_800;

export const TASK_UNASSIGNED_FILTER = "unassigned";

export const TASK_DEFAULT_STATUS = taskStatusSchema.enum.todo;
export const TASK_DEFAULT_PRIORITY = taskPrioritySchema.enum.medium;
export const TASK_DEFAULT_SORT_KEY = taskSortKeySchema.enum.createdAt;
export const TASK_DEFAULT_SORT_ORDER = paginationSortOrderSchema.enum.desc;
