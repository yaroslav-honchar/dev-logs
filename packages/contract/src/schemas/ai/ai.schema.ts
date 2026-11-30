import { z } from "zod";

import { taskDescriptionSchema, taskTitleSchema } from "../task";
import { AI_TRACE_MAX_NOTE_LENGTH, AI_TRACE_MAX_TOOL_NAME_LENGTH } from "./ai.constants";
import { aiModelCallOutcomeSchema, aiRunStatusSchema, aiToolCallOutcomeSchema, aiTraceStepKindSchema } from "./ai.fields";

const aiTraceTokensSchema = z.number().int().nonnegative().nullable();

const aiTraceStepBaseShape = {
  durationMs: z.number().int().nonnegative(),
  // Short reason for an invalid, failed or rejected step, built from a fixed vocabulary (field path and issue code);
  // never prompt text, user or model text, or a key.
  note: z.string().max(AI_TRACE_MAX_NOTE_LENGTH).optional(),
};

const aiModelCallStepSchema = z.object({
  ...aiTraceStepBaseShape,
  kind: z.literal(aiTraceStepKindSchema.enum["model-call"]),
  outcome: aiModelCallOutcomeSchema,
  // Null when the provider did not report usage (a failed call).
  inputTokens: aiTraceTokensSchema,
  outputTokens: aiTraceTokensSchema,
});

const aiToolCallStepSchema = z.object({
  ...aiTraceStepBaseShape,
  kind: z.literal(aiTraceStepKindSchema.enum["tool-call"]),
  // Name of a tool from the run's whitelist; a refused unknown tool is recorded as "(unknown)", never under the name
  // the model asked for.
  tool: z.string().max(AI_TRACE_MAX_TOOL_NAME_LENGTH),
  outcome: aiToolCallOutcomeSchema,
});

export const aiTraceStepSchema = z.discriminatedUnion("kind", [aiModelCallStepSchema, aiToolCallStepSchema]);

// Shared by every AI feature: steps in the order they ran.
export const aiTraceSchema = z.object({
  status: aiRunStatusSchema,
  steps: z.array(aiTraceStepSchema),
});

// The proposal can be saved as a task without a validation error.
export const aiTaskImprovementSchema = z.object({
  proposal: z.object({
    title: taskTitleSchema,
    description: taskDescriptionSchema,
  }),
  trace: aiTraceSchema,
});
