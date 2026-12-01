import { oc } from "@orpc/contract";

import {
  aiDailyPlanInputSchema,
  aiDailyPlanResultSchema,
  aiTaskDecompositionInputSchema,
  aiTaskDecompositionSchema,
  aiTaskImprovementInputSchema,
  aiTaskImprovementSchema,
} from "../schemas/ai";
import {
  aiUnavailableError,
  invalidAgentOutputError,
  notFoundError,
  taskSubtaskDepthError,
  validationError,
} from "./errors";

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

  decomposeTask: oc
    .route({ method: "POST", path: "/ai/task-decomposition", summary: "Split a top-level task into subtasks" })
    .errors({
      BAD_REQUEST: validationError,
      NOT_FOUND: notFoundError,
      SUBTASK_DEPTH: taskSubtaskDepthError,
      AI_UNAVAILABLE: aiUnavailableError,
      INVALID_AGENT_OUTPUT: invalidAgentOutputError,
    })
    .input(aiTaskDecompositionInputSchema)
    .output(aiTaskDecompositionSchema),

  planDay: oc
    .route({ method: "POST", path: "/ai/daily-plan", summary: "Build today's plan from a member's open tasks" })
    .errors({
      BAD_REQUEST: validationError,
      NOT_FOUND: notFoundError,
      AI_UNAVAILABLE: aiUnavailableError,
      INVALID_AGENT_OUTPUT: invalidAgentOutputError,
    })
    .input(aiDailyPlanInputSchema)
    .output(aiDailyPlanResultSchema),
};
