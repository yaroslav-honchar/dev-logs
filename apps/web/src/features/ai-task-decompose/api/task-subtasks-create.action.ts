"use server";

import { taskSubtasksCreateInputSchema } from "@packages/contract";

import { callApi } from "../../../shared/api";
import { type TaskSubtasksCreateOutcome, TaskSubtasksCreateOutcomes } from "../lib/task-decompose-outcome";
import { TaskSubtasksCreateReplies } from "./task-subtasks-create.server";

export type TaskSubtasksCreateActionInput = {
  readonly taskId: string;
  readonly items: readonly { readonly title: string; readonly description: string }[];
};

// Only the title and the description of each item go out; the server takes everything else from the parent.
export const createSubtasksAction = async (
  request: TaskSubtasksCreateActionInput,
): Promise<TaskSubtasksCreateOutcome> => {
  // The request is public input: the schema reads it (and strips extra keys), nothing is read before it.
  const input = taskSubtasksCreateInputSchema.safeParse({
    params: { id: request?.taskId },
    body: { items: request?.items },
  });

  if (!input.success) return { kind: "validation" };
  const result = await callApi((client) => TaskSubtasksCreateReplies.request(client, input.data));

  return TaskSubtasksCreateOutcomes.fromResult(result);
};
