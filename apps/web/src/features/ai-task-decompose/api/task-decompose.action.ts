"use server";

import { type AiTaskDecompositionInput, aiTaskDecompositionInputSchema } from "@packages/contract";

import { callApi } from "../../../shared/api";
import { type TaskDecomposeOutcome, TaskDecomposeOutcomes } from "../lib/task-decompose-outcome";
import { TaskDecomposeReplies } from "./task-decompose.server";

export const decomposeTaskAction = async (request: AiTaskDecompositionInput): Promise<TaskDecomposeOutcome> => {
  const input = aiTaskDecompositionInputSchema.safeParse(request);

  if (!input.success) return { kind: "validation" };
  return TaskDecomposeOutcomes.fromResult(await callApi((client) => TaskDecomposeReplies.request(client, input.data)));
};
