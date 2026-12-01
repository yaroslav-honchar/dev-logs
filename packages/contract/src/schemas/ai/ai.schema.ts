import { z } from "zod";

import { TASK_MAX_DESCRIPTION_LENGTH, taskDescriptionSchema, taskTitleSchema } from "../task";
import {
  AI_TASK_DECOMPOSITION_MAX_MISSING_POINT_LENGTH,
  AI_TASK_DECOMPOSITION_MAX_MISSING_POINTS,
  AI_TASK_DECOMPOSITION_MAX_PROPOSALS,
  AI_TASK_DECOMPOSITION_MAX_REASON_LENGTH,
  AI_TASK_DECOMPOSITION_MIN_MISSING_POINTS,
  AI_TASK_DECOMPOSITION_MIN_PROPOSALS,
  AI_TASK_DECOMPOSITION_TITLE_LINE_BREAK_PATTERN,
  AI_TASK_DECOMPOSITION_TITLE_TRAILING_STOP,
  AI_TRACE_MAX_NOTE_LENGTH,
  AI_TRACE_MAX_TOOL_NAME_LENGTH,
} from "./ai.constants";
import {
  aiModelCallOutcomeSchema,
  aiRunStatusSchema,
  aiTaskDecompositionKindSchema,
  aiToolCallOutcomeSchema,
  aiTraceStepKindSchema,
} from "./ai.fields";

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

const aiTaskDecompositionTextSchema = (maxLength: number) => z.string().trim().min(1).max(maxLength);

// Every proposal can be saved as a subtask: the title follows the task title rules and is one line without a full stop
// at the end; the description is not empty.
export const aiTaskDecompositionProposalSchema = z.object({
  title: taskTitleSchema
    .refine((title) => !AI_TASK_DECOMPOSITION_TITLE_LINE_BREAK_PATTERN.test(title), { error: "Must be one line" })
    .refine((title) => !title.endsWith(AI_TASK_DECOMPOSITION_TITLE_TRAILING_STOP), {
      error: "Must not end with a full stop",
    }),
  description: aiTaskDecompositionTextSchema(TASK_MAX_DESCRIPTION_LENGTH),
});

// The agent parses the model output with this schema, so the router never returns what the contract would refuse.
export const aiTaskDecompositionOutcomeSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal(aiTaskDecompositionKindSchema.enum["not-worth-splitting"]),
    reason: aiTaskDecompositionTextSchema(AI_TASK_DECOMPOSITION_MAX_REASON_LENGTH),
  }),
  z.object({
    kind: z.literal(aiTaskDecompositionKindSchema.enum["needs-detail"]),
    missingPoints: z
      .array(aiTaskDecompositionTextSchema(AI_TASK_DECOMPOSITION_MAX_MISSING_POINT_LENGTH))
      .min(AI_TASK_DECOMPOSITION_MIN_MISSING_POINTS)
      .max(AI_TASK_DECOMPOSITION_MAX_MISSING_POINTS),
  }),
  z.object({
    kind: z.literal(aiTaskDecompositionKindSchema.enum.proposals),
    proposals: z
      .array(aiTaskDecompositionProposalSchema)
      .min(AI_TASK_DECOMPOSITION_MIN_PROPOSALS)
      .max(AI_TASK_DECOMPOSITION_MAX_PROPOSALS),
  }),
]);

export const aiTaskDecompositionSchema = z.object({
  outcome: aiTaskDecompositionOutcomeSchema,
  trace: aiTraceSchema,
});
