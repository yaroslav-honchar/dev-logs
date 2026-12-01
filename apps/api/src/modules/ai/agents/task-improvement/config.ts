import type { AgentRunLimits } from "../../runtime/runtime.types";

// The model of "Improve task": GPT-6 Sol, the engineer's choice after QA (it passed AC-LLM-01 … AC-LLM-05 on 14 cases
// × 3 runs, about $0.65 per 100 requests). The cheaper GPT-6 Luna (`gpt-6-luna`, about $0.04 per 100) failed AC-LLM-01
// in QA run 1: it dropped a stated fact in 2 of 3 runs of one case.
export const TASK_IMPROVEMENT_MODEL = "gpt-6-sol";

// First call plus one repair; no tools.
export const TASK_IMPROVEMENT_MAX_STEPS = 2;

// Two calls of up to 30 s each (the repair included), decision of 2026-11-30.
export const TASK_IMPROVEMENT_OVERALL_TIMEOUT_MS = 60_000;

// Per call. The answer is JSON with a title (up to 200 characters) and a description (up to 5000). Ukrainian text can
// cost about one token per character, so 5000 + 200 characters and the JSON frame are about 5300 tokens; the rest of
// the number is room for a reasoning model's own thinking, which counts against the same limit. A cut answer is
// invalid output (AC-BE-09), so a limit that is too low turns long tasks into 502s.
export const TASK_IMPROVEMENT_MAX_OUTPUT_TOKENS = 8000;

export const TASK_IMPROVEMENT_LIMITS: AgentRunLimits = {
  maxSteps: TASK_IMPROVEMENT_MAX_STEPS,
  overallTimeoutMs: TASK_IMPROVEMENT_OVERALL_TIMEOUT_MS,
  maxOutputTokens: TASK_IMPROVEMENT_MAX_OUTPUT_TOKENS,
};
