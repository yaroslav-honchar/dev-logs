"use server";

import { type AiDailyPlanInput, aiDailyPlanInputSchema } from "@packages/contract";

import { callApi } from "../../../shared/api";
import { type DailyPlanOutcome, DailyPlanOutcomes } from "../lib/daily-plan-outcome";
import { DailyPlanReplies } from "./daily-plan.server";

export const planDayAction = async (request: AiDailyPlanInput): Promise<DailyPlanOutcome> => {
  const input = aiDailyPlanInputSchema.safeParse(request);

  if (!input.success) return { kind: "validation" };
  return DailyPlanOutcomes.fromResult(await callApi((client) => DailyPlanReplies.request(client, input.data)));
};
