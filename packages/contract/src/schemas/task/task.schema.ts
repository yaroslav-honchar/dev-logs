import { z } from "zod";

import { memberIdSchema } from "../member";
import { createPaginationResponseSchema } from "../pagination";
import { taskIdSchema, taskPrioritySchema, taskStatusSchema } from "./task.fields";

export const taskSchema = z.object({
  id: taskIdSchema,
  title: z.string(),
  description: z.string(),
  status: taskStatusSchema,
  priority: taskPrioritySchema,
  parentId: taskIdSchema.nullable(),
  assigneeId: memberIdSchema.nullable(),
  subtaskCount: z.number().int().min(0),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

export const taskPageSchema = createPaginationResponseSchema(taskSchema);
