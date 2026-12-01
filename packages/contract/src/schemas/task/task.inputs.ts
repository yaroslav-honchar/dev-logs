import { z } from "zod";

import { memberIdSchema } from "../member";
import { createPaginationOptionsSchema } from "../pagination";
import {
  TASK_DEFAULT_PRIORITY,
  TASK_DEFAULT_SORT_KEY,
  TASK_DEFAULT_SORT_ORDER,
  TASK_DEFAULT_STATUS,
  TASK_MAX_DESCRIPTION_LENGTH,
  TASK_MAX_TITLE_LENGTH,
  TASK_SUBTASKS_CREATE_MAX_ITEMS,
  TASK_SUBTASKS_CREATE_MIN_ITEMS,
  TASK_UNASSIGNED_FILTER,
} from "./task.constants";
import { taskEstimateMinutesSchema } from "./task.estimate";
import { taskIdSchema, taskPrioritySchema, taskSortKeySchema, taskStatusSchema } from "./task.fields";

export const taskTitleSchema = z.string().trim().min(1).max(TASK_MAX_TITLE_LENGTH);
export const taskDescriptionSchema = z.string().max(TASK_MAX_DESCRIPTION_LENGTH);

export const taskParamsSchema = z.object({ id: taskIdSchema });

export const taskCreateInputSchema = z.object({
  title: taskTitleSchema,
  description: taskDescriptionSchema.optional(),
  status: taskStatusSchema.default(TASK_DEFAULT_STATUS),
  priority: taskPrioritySchema.default(TASK_DEFAULT_PRIORITY),
  parentId: taskIdSchema.optional(),
  assigneeId: memberIdSchema.nullable().optional(),
  // Absent or null: no estimate.
  estimateMinutes: taskEstimateMinutesSchema.nullable().optional(),
});

// Only title and description: any other key (status, priority, assigneeId, parentId, ...) is stripped, so the server
// takes those values from the parent.
export const taskSubtaskCreateItemSchema = z.object({
  title: taskTitleSchema,
  description: taskDescriptionSchema,
});

export const taskSubtasksCreateBodySchema = z.object({
  items: z
    .array(taskSubtaskCreateItemSchema)
    .min(TASK_SUBTASKS_CREATE_MIN_ITEMS)
    .max(TASK_SUBTASKS_CREATE_MAX_ITEMS),
});

export const taskSubtasksCreateInputSchema = z.object({ params: taskParamsSchema, body: taskSubtasksCreateBodySchema });

const taskUpdatableFieldsShape = {
  title: taskTitleSchema.optional(),
  description: taskDescriptionSchema.optional(),
  status: taskStatusSchema.optional(),
  priority: taskPrioritySchema.optional(),
  // null removes the assignee.
  assigneeId: memberIdSchema.nullable().optional(),
  // Absent keeps the estimate, null clears it.
  estimateMinutes: taskEstimateMinutesSchema.nullable().optional(),
};

export const taskUpdateBodySchema = z
  .object({
    ...taskUpdatableFieldsShape,
    // The parent cannot change: a known field that is sent at all is refused, not ignored.
    parentId: z.never({ error: "The parent of a task cannot be changed" }).optional(),
  })
  .refine(
    (input) => Object.entries(input).some(([field, value]) => field in taskUpdatableFieldsShape && value !== undefined),
    { error: "At least one field to update is required" },
  );

export const taskUpdateInputSchema = z.object({ params: taskParamsSchema, body: taskUpdateBodySchema });

export const taskByIdInputSchema = z.object({ params: taskParamsSchema });

export const taskListInputSchema = createPaginationOptionsSchema({
  sortKeySchema: taskSortKeySchema,
  defaultSortKey: TASK_DEFAULT_SORT_KEY,
  defaultSortOrder: TASK_DEFAULT_SORT_ORDER,
}).extend({
  status: taskStatusSchema.optional(),
  parentId: taskIdSchema.optional(),
  // A member id or "unassigned". With it the list returns tasks of any level, not only top-level ones.
  assigneeId: z.union([memberIdSchema, z.literal(TASK_UNASSIGNED_FILTER)]).optional(),
  // Tasks created at or after this moment (inclusive); a UTC or offset date-time, a future one is valid.
  createdFrom: z.iso.datetime({ offset: true }).optional(),
});
