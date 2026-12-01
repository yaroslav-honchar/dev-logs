import type { z } from "zod";

import type { taskPrioritySchema, taskSortKeySchema, taskStatusSchema } from "./task.fields";
import type {
  taskByIdInputSchema,
  taskCreateInputSchema,
  taskListInputSchema,
  taskSubtasksCreateInputSchema,
  taskUpdateBodySchema,
  taskUpdateInputSchema,
} from "./task.inputs";
import type { taskAssigneeSchema, taskPageSchema, taskParentSchema, taskSchema } from "./task.schema";

export type Task = z.infer<typeof taskSchema>;

export type TaskAssignee = z.infer<typeof taskAssigneeSchema>;

export type TaskParent = z.infer<typeof taskParentSchema>;

export type TaskPage = z.infer<typeof taskPageSchema>;

export type TaskStatus = z.infer<typeof taskStatusSchema>;

export type TaskPriority = z.infer<typeof taskPrioritySchema>;

export type TaskSortKey = z.infer<typeof taskSortKeySchema>;

export type TaskCreateInput = z.infer<typeof taskCreateInputSchema>;

export type TaskUpdateBody = z.infer<typeof taskUpdateBodySchema>;

export type TaskUpdateInput = z.infer<typeof taskUpdateInputSchema>;

export type TaskSubtasksCreateInput = z.infer<typeof taskSubtasksCreateInputSchema>;

export type TaskByIdInput = z.infer<typeof taskByIdInputSchema>;

export type TaskListInput = z.infer<typeof taskListInputSchema>;

// What a caller sends: the input side of the schema (defaults not yet filled in), for code that has no `zod`.
export type TaskCreateRequest = z.input<typeof taskCreateInputSchema>;

export type TaskSubtasksCreateRequest = z.input<typeof taskSubtasksCreateInputSchema>;

export type TaskUpdateRequest = z.input<typeof taskUpdateInputSchema>;

export type TaskListRequest = z.input<typeof taskListInputSchema>;
