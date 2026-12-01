import type { AgentRunLimits } from "../../runtime/runtime.types";

// The model of the daily plan: GPT-6 Sol, the engineer's choice (task 0008 Decisions), as for the other agents.
export const DAILY_PLAN_MODEL = "gpt-6-sol";

// Up to 5 rounds of reading (the list pages, the details) and the answer, or the answer and one repair: 6 model calls
// in all, the repair included (Q-5). The limit is what keeps a model that asks for a tool every time from costing
// without bound; at it the run is a failure without a plan.
export const DAILY_PLAN_MAX_STEPS = 6;

// 30 s per call (`AGENT_CALL_TIMEOUT_MS`), 90 s for the whole run (Q-5).
export const DAILY_PLAN_OVERALL_TIMEOUT_MS = 90_000;

// Per call: the order (10 reasons) and the blocked section (up to 100 notes) as JSON; the rest is a reasoning model's
// own thinking, which counts against the same limit. A cut answer is invalid output (one repair, then 502).
export const DAILY_PLAN_MAX_OUTPUT_TOKENS = 16_000;

export const DAILY_PLAN_LIMITS: AgentRunLimits = {
  maxSteps: DAILY_PLAN_MAX_STEPS,
  overallTimeoutMs: DAILY_PLAN_OVERALL_TIMEOUT_MS,
  maxOutputTokens: DAILY_PLAN_MAX_OUTPUT_TOKENS,
};
