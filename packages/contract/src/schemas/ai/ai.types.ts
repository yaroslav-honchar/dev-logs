import type { z } from "zod";

import type { aiDailyPlanStatusSchema, aiRunStatusSchema, aiTaskDecompositionKindSchema, aiTraceStepKindSchema, aiTraceStepOutcomeSchema } from "./ai.fields";
import type { aiDailyPlanInputSchema, aiTaskDecompositionInputSchema, aiTaskImprovementInputSchema } from "./ai.inputs";
import type { aiDailyPlanBlockedItemSchema, aiDailyPlanOrderItemSchema, aiDailyPlanResultSchema, aiDailyPlanSchema, aiDailyPlanTaskSchema, aiTaskDecompositionOutcomeSchema, aiTaskDecompositionProposalSchema, aiTaskDecompositionSchema, aiTaskImprovementSchema, aiTraceSchema, aiTraceStepSchema } from "./ai.schema";

export type AiRunStatus = z.infer<typeof aiRunStatusSchema>;

export type AiTraceStepKind = z.infer<typeof aiTraceStepKindSchema>;

export type AiTraceStepOutcome = z.infer<typeof aiTraceStepOutcomeSchema>;

export type AiTraceStep = z.infer<typeof aiTraceStepSchema>;

export type AiTrace = z.infer<typeof aiTraceSchema>;

export type AiTaskImprovement = z.infer<typeof aiTaskImprovementSchema>;

export type AiTaskImprovementInput = z.infer<typeof aiTaskImprovementInputSchema>;

export type AiTaskDecompositionKind = z.infer<typeof aiTaskDecompositionKindSchema>;

export type AiTaskDecomposition = z.infer<typeof aiTaskDecompositionSchema>;

export type AiTaskDecompositionInput = z.infer<typeof aiTaskDecompositionInputSchema>;

export type AiTaskDecompositionOutcome = z.infer<typeof aiTaskDecompositionOutcomeSchema>;

export type AiTaskDecompositionProposal = z.infer<typeof aiTaskDecompositionProposalSchema>;

export type AiDailyPlanStatus = z.infer<typeof aiDailyPlanStatusSchema>;

export type AiDailyPlanInput = z.infer<typeof aiDailyPlanInputSchema>;

export type AiDailyPlanTask = z.infer<typeof aiDailyPlanTaskSchema>;

export type AiDailyPlanOrderItem = z.infer<typeof aiDailyPlanOrderItemSchema>;

export type AiDailyPlanBlockedItem = z.infer<typeof aiDailyPlanBlockedItemSchema>;

export type AiDailyPlan = z.infer<typeof aiDailyPlanSchema>;

export type AiDailyPlanResult = z.infer<typeof aiDailyPlanResultSchema>;
