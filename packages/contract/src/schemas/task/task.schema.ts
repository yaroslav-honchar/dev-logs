import { z } from "zod";

import { memberIdSchema } from "../member";
import { createPaginationResponseSchema } from "../pagination";
import { taskEstimateMinutesSchema } from "./task.estimate";
import { taskIdSchema, taskPrioritySchema, taskStatusSchema } from "./task.fields";

export const taskAssigneeSchema = z.object({ id: memberIdSchema, name: z.string() });

export const taskParentSchema = z.object({ id: taskIdSchema, title: z.string() });

export const taskSchema = z.object({
  id: taskIdSchema,
  title: z.string(),
  description: z.string(),
  status: taskStatusSchema,
  priority: taskPrioritySchema,
  // Whole minutes; null when the task has no estimate.
  estimateMinutes: taskEstimateMinutesSchema.nullable(),
  parent: taskParentSchema.nullable(),
  assignee: taskAssigneeSchema.nullable(),
  subtaskCount: z.number().int().min(0),
  // Direct subtasks with status `done`; 0 for a task without subtasks and for a subtask.
  subtaskDoneCount: z.number().int().min(0),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

export const taskPageSchema = createPaginationResponseSchema(taskSchema);
