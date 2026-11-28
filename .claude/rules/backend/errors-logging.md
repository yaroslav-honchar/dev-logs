---
paths:
  - "apps/api/**"
---

# Errors and logging

- Domain errors are typed (`NotFoundError`, `ValidationError`, `ConflictError`, `AiUnavailableError`, …) with a stable `code`. Services throw them; they never build HTTP responses.
- One mapping layer at the router edge turns them into the oRPC typed errors declared in the contract (`NOT_FOUND`, `BAD_REQUEST`, …, see `_shared/contracts.md`) with the matching HTTP status; an Express error handler catches anything outside oRPC routes. Unknown errors → 500 with a generic message.
- Never send stack traces, SQL, file paths or LLM provider errors to the client.
- Logging: `pino` only, no `console.*`. Structured fields (`requestId`, `taskId`, `agent`, `step`), not string concatenation.
- Redact secrets and PII: API keys, `authorization` headers, full prompts with user text at `info` level (full prompts only at `debug`, off by default).
- AI agent runs log each step (tool name, duration, outcome, token usage) — this trace is also what the README describes.
