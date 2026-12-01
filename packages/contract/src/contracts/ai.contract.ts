import { oc } from "@orpc/contract";

import { aiTaskImprovementInputSchema, aiTaskImprovementSchema } from "../schemas/ai";
import { aiUnavailableError, invalidAgentOutputError, validationError } from "./errors";

export const aiContract = {
  improveTask: oc
    .route({ method: "POST", path: "/ai/task-improvement", summary: "Propose a clearer task title and description" })
    .errors({
      BAD_REQUEST: validationError,
      AI_UNAVAILABLE: aiUnavailableError,
      INVALID_AGENT_OUTPUT: invalidAgentOutputError,
    })
    .input(aiTaskImprovementInputSchema)
    .output(aiTaskImprovementSchema),
};
