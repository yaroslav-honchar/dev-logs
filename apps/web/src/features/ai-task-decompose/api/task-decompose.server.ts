import "server-only";
import type { AiTaskDecompositionInput } from "@packages/contract";
import type { ApiClient } from "@packages/contract/client";

import { aiTaskDecompositionSchema } from "@packages/contract";
import { isDefinedError, safe } from "@packages/contract/client";

import type { TaskDecomposeReply } from "../lib/task-decompose-outcome";

export class TaskDecomposeReplies {
  // The refusals of this feature are answers, not failures. A 404 and anything else is thrown for `callApi` to map
  // (404, the rate limit and the validation error become their own outcome there).
  static async request(client: ApiClient, input: AiTaskDecompositionInput): Promise<TaskDecomposeReply> {
    const { data, error } = await safe(client.ai.decomposeTask(input));

    if (error === null) {
      const decomposition = aiTaskDecompositionSchema.safeParse(data);

      return decomposition.success ? { kind: "outcome", outcome: decomposition.data.outcome } : { kind: "failed" };
    }

    if (isDefinedError(error) && error.code === "AI_UNAVAILABLE") return { kind: "unavailable" };
    if (isDefinedError(error) && error.code === "INVALID_AGENT_OUTPUT") return { kind: "invalid-output" };
    if (isDefinedError(error) && error.code === "SUBTASK_DEPTH") return { kind: "subtask-depth" };
    throw error;
  }
}
