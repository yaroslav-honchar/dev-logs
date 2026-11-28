---
paths:
  - "packages/contracts/**"
  - "apps/api/src/**/*.router.ts"
  - "apps/web/src/shared/api/**"
  - "apps/web/src/entities/**/api/**"
---

# Contracts — contract first

`packages/contracts` (ts-rest + zod) is the single source of truth for the HTTP API.

- **Order of any API change:** contract → backend → frontend. A full-stack task starts with a contract phase that both code reviewers approve before backend and frontend work begin.
- Schemas live in `packages/contracts/src/schemas/`; types come from `z.infer` — never hand-written duplicates on either side.
- Server: `@ts-rest/express` validates body, query and params; response validation is on.
- Error shape everywhere: `{ error: { code, message, details? } }`. `code` is a stable machine-readable string.
- Dates are ISO strings (`z.string().datetime()`), never `Date`.
- IDs and enums (`status`, `priority`) come from the contract; no string literals scattered in apps.
- A breaking change (removed field, narrowed type, renamed route) needs the engineer's approval and both sides updated in the same task.
- Update `packages/contracts/CLAUDE.md` when routes or schemas change.
