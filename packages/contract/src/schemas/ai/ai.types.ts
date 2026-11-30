import type { z } from "zod";

import type { aiRunStatusSchema, aiTraceStepKindSchema, aiTraceStepOutcomeSchema } from "./ai.fields";
import type { aiTaskImprovementInputSchema } from "./ai.inputs";
import type { aiTaskImprovementSchema, aiTraceSchema, aiTraceStepSchema } from "./ai.schema";

export type AiRunStatus = z.infer<typeof aiRunStatusSchema>;

export type AiTraceStepKind = z.infer<typeof aiTraceStepKindSchema>;

export type AiTraceStepOutcome = z.infer<typeof aiTraceStepOutcomeSchema>;

export type AiTraceStep = z.infer<typeof aiTraceStepSchema>;

export type AiTrace = z.infer<typeof aiTraceSchema>;

export type AiTaskImprovement = z.infer<typeof aiTaskImprovementSchema>;

export type AiTaskImprovementInput = z.infer<typeof aiTaskImprovementInputSchema>;
