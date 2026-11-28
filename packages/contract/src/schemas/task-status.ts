import { z } from "zod";

export const taskStatusSchema = z.enum(["todo", "in-progress", "done"]);

export type TaskStatus = z.infer<typeof taskStatusSchema>;
