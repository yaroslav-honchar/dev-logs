---
paths:
  - "apps/api/**"
  - "packages/contract/**"
---

# Backend security

## HTTP surface
- Only the Next.js server calls the API (BFF, `.claude/rules/frontend/server-client.md`): it listens on `127.0.0.1` by default, and CORS stays off — browsers never call it directly.
- `helmet()`. oRPC parses request bodies itself: no `express.json()` in front of its routes; the body size limit is set through oRPC (small limit).
- `express-rate-limit` on all routes, stricter on `/api/ai/*` (every call costs money).
- Every input is validated by the contract (body, query, params). Unknown fields are stripped — no mass assignment: only whitelisted fields reach the service (a client cannot set `id`, `createdAt`, `parentId` of another tree, …).
- IDs from the URL are validated and checked to exist before use; 404 for missing, never 500.

## Data
- Parameterized queries only (see `db-drizzle.md`). The LLM never produces SQL or query fragments.
- Limits on string lengths and list sizes come from the contract (title, description, number of subtasks created at once).

## Secrets and config
- Secrets only from env via `ConfigService` (`config/`); the app fails fast at startup when a required variable is missing or invalid, `OPENAI_API_KEY` included — the message names the variables, never their values.
- Never log, return or embed secrets in errors. `.env` / `.env.local` are never read by agents.

## Errors
- No stack traces or internal messages in responses (see `errors-logging.md`).

## Review checklist
Input validated by contract? Whitelisted fields only? Rate-limited? Errors generic? Secrets out of logs? Destructive operation confirmed?
