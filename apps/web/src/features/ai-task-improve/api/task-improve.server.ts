import "server-only";
import type { AiTaskImprovementInput } from "@packages/contract";
import type { ApiClient } from "@packages/contract/client";

import { aiTaskImprovementSchema } from "@packages/contract";
import { isDefinedError, safe } from "@packages/contract/client";

import type { TaskImproveReply } from "../lib/task-improve-outcome";

export class TaskImproveReplies {
  // The two refusals of this feature are answers, not failures. Anything else is thrown for `callApi` to map (the rate
  // limit and the validation error become their own outcome there).
  static async request(client: ApiClient, input: AiTaskImprovementInput): Promise<TaskImproveReply> {
    const { data, error } = await safe(client.ai.improveTask(input));

    if (error === null) {
      const improvement = aiTaskImprovementSchema.safeParse(data);

      return improvement.success ? { kind: "proposal", proposal: improvement.data.proposal } : { kind: "failed" };
    }

    if (isDefinedError(error) && error.code === "AI_UNAVAILABLE") return { kind: "unavailable" };
    if (isDefinedError(error) && error.code === "INVALID_AGENT_OUTPUT") return { kind: "invalid-output" };
    throw error;
  }
}
