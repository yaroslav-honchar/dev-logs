---
paths:
  - "packages/contract/**"
  - "apps/api/src/**/*.router.ts"
  - "apps/web/src/shared/api/**"
  - "apps/web/src/entities/**/api/**"
---

# Contracts — contract first

`packages/contract` (package `@packages/contract`; oRPC contract + zod 4) is the single source of truth for the HTTP API. oRPC stays at the edges — contract, routers, API client; services and domain code never import it.

- **Order of any API change:** contract → backend → frontend. A full-stack task starts with a contract phase that both code reviewers approve before backend and frontend work begin.
- Schemas live in `packages/contract/src/schemas/`; types come from `z.infer` — never hand-written duplicates on either side.
- Server: the oRPC OpenAPI handler (REST routes) validates input from the contract; output validation is on.
- Apps depend on the package with `workspace:*`, so it never resolves from the npm registry.
- Use only the oRPC parts we need: OpenAPI handler and link, typed errors. Not without the engineer's approval: the RPC protocol/serializer, the CORS plugin, the OpenAPI reference UI plugin, zod smart coercion — all had past advisories (fixed, but not needed here).
- Errors: oRPC typed errors declared in the contract (`.errors({ NOT_FOUND: … })`); `code` is a stable machine-readable string. No other error shape.
- Dates are ISO strings (`z.iso.datetime()`), never `Date`.
- IDs and enums (`status`, `priority`) come from the contract; no string literals scattered in apps.
- **Entities reference each other by id, never by a copy of the other entity's fields** (a task holds `assigneeId`, not the assignee's name): a copy goes stale when the source changes. A consumer that needs the other entity's data reads it from that entity. Denormalisation only with the engineer's approval and a stated way to keep the copy in sync.
- A breaking change (removed field, narrowed type, renamed route) needs the engineer's approval and both sides updated in the same task.
- Update `packages/contract/CLAUDE.md` when routes or schemas change.
