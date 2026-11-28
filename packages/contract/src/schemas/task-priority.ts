import { z } from "zod";

export const taskPrioritySchema = z.enum(["low", "medium", "high"]);

export type TaskPriority = z.infer<typeof taskPrioritySchema>;
