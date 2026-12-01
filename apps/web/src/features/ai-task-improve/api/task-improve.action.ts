"use server";

import { type AiTaskImprovementInput, aiTaskImprovementInputSchema } from "@packages/contract";

import { callApi } from "../../../shared/api";
import { type TaskImproveOutcome, TaskImproveOutcomes } from "../lib/task-improve-outcome";
import { TaskImproveReplies } from "./task-improve.server";

export const improveTaskAction = async (request: AiTaskImprovementInput): Promise<TaskImproveOutcome> => {
  const input = aiTaskImprovementInputSchema.safeParse(request);

  if (!input.success) return { kind: "validation" };
  return TaskImproveOutcomes.fromResult(await callApi((client) => TaskImproveReplies.request(client, input.data)));
};
