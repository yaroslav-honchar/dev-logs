import "server-only";
import type { AiDailyPlanInput } from "@packages/contract";
import type { ApiClient } from "@packages/contract/client";

import { aiDailyPlanResultSchema } from "@packages/contract";
import { isDefinedError, safe } from "@packages/contract/client";

import type { DailyPlanReply } from "../lib/daily-plan-outcome";

export class DailyPlanReplies {
  // The two AI refusals are answers, not failures. A 404 and anything else is thrown for `callApi` to map
  // (404, the rate limit and the validation error become their own outcome there).
  static async request(client: ApiClient, input: AiDailyPlanInput): Promise<DailyPlanReply> {
    const { data, error } = await safe(client.ai.planDay(input));

    if (error === null) {
      const result = aiDailyPlanResultSchema.safeParse(data);

      return result.success ? { kind: "plan", plan: result.data.plan } : { kind: "failed" };
    }

    if (isDefinedError(error) && error.code === "AI_UNAVAILABLE") return { kind: "unavailable" };
    if (isDefinedError(error) && error.code === "INVALID_AGENT_OUTPUT") return { kind: "invalid-output" };
    throw error;
  }
}
