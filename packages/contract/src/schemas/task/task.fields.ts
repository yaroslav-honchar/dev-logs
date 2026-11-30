import { z } from "zod";

export const taskIdSchema = z.uuid();

export const taskStatusSchema = z.enum(["todo", "in-progress", "done", "blocked"]);

export const taskPrioritySchema = z.enum(["low", "medium", "high"]);

export const taskSortKeySchema = z.enum(["priority", "createdAt"]);
