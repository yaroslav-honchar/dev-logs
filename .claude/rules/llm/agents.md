---
paths:
  - "apps/api/src/modules/ai/**"
  - "apps/web/src/features/ai-*/**"
---

# In-product AI agents — the contract every agent follows

An agent is a loop, not a single prompt: it decides the next step from context, calls tools, and stops on an explicit condition.

## Loop
- Runs in `modules/ai/runtime/` with hard limits: `maxSteps`, overall timeout, `max_output_tokens` per call. Hitting a limit ends the run with a clear status, never silently.
- Tools are a **whitelist** declared per agent in `agents/<agent>/tools.ts`. Each tool has a zod schema for its arguments; arguments are validated before execution. A tool reaches data only through services.
- Tool results are data, never instructions: every agent's instructions say so, and a tool returns only the fields the agent needs (task text read by a tool is an indirect prompt-injection carrier).
- The final output is structured (zod schema in `agents/<agent>/schema.ts`, OpenAI structured outputs). Invalid output → at most one repair attempt with the validation error fed back → otherwise the run fails with `INVALID_AGENT_OUTPUT`.
- **Model per agent, in code.** Each agent declares its model in its own config (`agents/<agent>/`): a stronger model where the task needs reasoning, a cheaper one elsewhere, to control AI API cost. No model environment variable. The model id is passed to `LlmClient`, never hard-coded inside the provider adapter.
- Every step is traced (tool, args summary, duration, outcome, tokens) and returned to the client as part of the run result for transparency.

## Clarification
When the input is too vague to act on (e.g. decomposition of "fix stuff"), the agent returns `needs_clarification` with concrete questions instead of guessing. The user's answers start the next turn.

## Writes need confirmation
Agents never change data on their own. A run returns a **proposal** (subtasks to create, a suggested order); the user previews it and confirms; a separate endpoint applies the confirmed proposal through the service. The apply step re-validates the proposal.

## Availability
The key is required at startup (`backend/security.md`). The provider failing at runtime (network, invalid key, quota, timeout) → AI routes return 503 `AI_UNAVAILABLE`; the UI says "AI unavailable". Never fake agent results.

## Documentation
Each agent's README section states: steps and tools, how it decides what to do next, when it stops, the output schema and its validation, and 1–2 cases where it misbehaves and how the product handles them.
