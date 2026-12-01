import { z } from "zod";

export const aiTraceStepKindSchema = z.enum(["model-call", "tool-call"]);

// A model call is valid, invalid (output rejected by its schema or cut by the output limit) or failed (provider error).
export const aiModelCallOutcomeSchema = z.enum(["valid", "invalid", "failed"]);

// A tool call ran (valid), failed while running, or was rejected before running (unknown tool, bad arguments).
export const aiToolCallOutcomeSchema = z.enum(["valid", "failed", "rejected"]);

export const aiTraceStepOutcomeSchema = z.enum(["valid", "invalid", "failed", "rejected"]);

// The one outcome of a decompose run.
export const aiTaskDecompositionKindSchema = z.enum(["not-worth-splitting", "needs-detail", "proposals"]);

// How a run ended; a reached limit is named. Provider failure and invalid output are errors, not statuses.
export const aiRunStatusSchema = z.enum(["completed", "step-limit", "time-limit"]);

// "nothing-to-plan": the person has no open tasks, no model was called; the order and the blocked section are empty.
export const aiDailyPlanStatusSchema = z.enum(["planned", "nothing-to-plan"]);
