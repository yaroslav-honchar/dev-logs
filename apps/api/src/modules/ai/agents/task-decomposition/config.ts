import type { AgentRunLimits } from "../../runtime/runtime.types";

// The model of decomposition: GPT-6 Sol, the engineer's choice (task 0007 Decisions), as for "Improve task".
export const TASK_DECOMPOSITION_MODEL = "gpt-6-sol";

// The tool call, the answer and one repair (decision of 2026-12-01, Q-3).
export const TASK_DECOMPOSITION_MAX_STEPS = 3;

// 30 s per call, 60 s for the whole run (the repair included).
export const TASK_DECOMPOSITION_OVERALL_TIMEOUT_MS = 60_000;

// Per call. The answer is one outcome as JSON. The absolute worst case, 8 proposals of a 200-character title and a
// 5000-character description, is about 42000 tokens at one token per Ukrainian character; sizing for it would let one
// runaway answer spend that much on every call, and a proposal is a step ("Write the report section"), not a page.
// 16000 holds 8 proposals of about 1000 characters each (about 9000 tokens with the JSON frame) and leaves the rest for
// a reasoning model's own thinking, which counts against the same limit. A cut answer is invalid output (one repair,
// then 502), so a task that needs more is told to be shorter instead of costing without bound.
export const TASK_DECOMPOSITION_MAX_OUTPUT_TOKENS = 16_000;

export const TASK_DECOMPOSITION_LIMITS: AgentRunLimits = {
  maxSteps: TASK_DECOMPOSITION_MAX_STEPS,
  overallTimeoutMs: TASK_DECOMPOSITION_OVERALL_TIMEOUT_MS,
  maxOutputTokens: TASK_DECOMPOSITION_MAX_OUTPUT_TOKENS,
};
