import { paginationSortOrderSchema } from "../pagination";
import { taskPrioritySchema, taskSortKeySchema, taskStatusSchema } from "./task.fields";

export const TASK_MAX_TITLE_LENGTH = 200;
export const TASK_MAX_DESCRIPTION_LENGTH = 5000;

export const TASK_UNASSIGNED_FILTER = "unassigned";

export const TASK_DEFAULT_STATUS = taskStatusSchema.enum.todo;
export const TASK_DEFAULT_PRIORITY = taskPrioritySchema.enum.medium;
export const TASK_DEFAULT_SORT_KEY = taskSortKeySchema.enum.createdAt;
export const TASK_DEFAULT_SORT_ORDER = paginationSortOrderSchema.enum.desc;
