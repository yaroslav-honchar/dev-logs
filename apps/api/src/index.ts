import { contract, taskPrioritySchema, taskStatusSchema, type TaskStatus } from "@packages/contract";

export const initialStatus: TaskStatus = taskStatusSchema.enum.todo;
export const priorities = taskPrioritySchema.options;
export { contract };
