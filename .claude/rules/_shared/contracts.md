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
- Schemas live in `packages/contract/src/schemas/<entity>/` (`task/`, `member/`, `pagination/`), one folder per entity or concern even for one file, split by role:
  - `<entity>.constants.ts` — limits, special filter values, sort keys, defaults;
  - `<entity>.fields.ts` — field building blocks without limits (id, enums); a field bound to a limit from `constants.ts` (`taskTitleSchema`) lives in `<entity>.inputs.ts`, because `constants.ts` imports the enums from `fields.ts` and the reverse import would be a cycle;
  - `<entity>.schema.ts` — the entity as the API returns it (and its page);
  - `<entity>.inputs.ts` — route inputs (create, update params/body, by id, list);
  - `<entity>.types.ts` — all `z.infer` types;
  - `index.ts` — the entity's public exports, named; `src/index.ts` re-exports them by name too. No `export *` anywhere: the public API is exactly the names listed, a helper added for local use never leaks into it.
  A role the entity does not have gets no file. `contracts/` stays flat; an error specific to an entity is defined next to its contract, shared errors in `contracts/errors.ts`.
- Types come from `z.infer` — never hand-written duplicates on either side. Names follow "Entity first in names" (`code-style.md`).
- Server: the oRPC OpenAPI handler (REST routes) validates input from the contract; output validation is on.
- Apps depend on the package with `workspace:*`, so it never resolves from the npm registry.
- Entry points of `@packages/contract`: `.` — schemas, types, `contract` (both sides); `./server` — the server side of oRPC (`implement`, the OpenAPI handler), imported only by `apps/api`; `./client` — the typed client and the OpenAPI link, imported only by the web server's API layer in `apps/web` (never by browser code) and by `apps/api` tests that call the composed app through it. Apps never import `@orpc/*` directly; `apps/web` must not import `./server` (ESLint `no-restricted-imports`).
- Use only the oRPC parts we need: OpenAPI handler and link, typed errors. Not without the engineer's approval: the RPC protocol/serializer, the CORS plugin, the OpenAPI reference UI plugin, zod smart coercion — all had past advisories (fixed, but not needed here).
- Errors: oRPC typed errors declared in the contract (`.errors({ NOT_FOUND: … })`); `code` is a stable machine-readable string. No other error shape.
- Dates are ISO strings (`z.iso.datetime()`), never `Date`.
- IDs and enums (`status`, `priority`) come from the contract; no string literals scattered in apps.
- **Entities reference each other by id, never by a copy of the other entity's fields** (a task holds `assigneeId`, not the assignee's name): a copy goes stale when the source changes. A consumer that needs the other entity's data reads it from that entity. Denormalisation only with the engineer's approval and a stated way to keep the copy in sync.
- A breaking change (removed field, narrowed type, renamed route) needs the engineer's approval and both sides updated in the same task.
- Update `packages/contract/CLAUDE.md` when routes or schemas change.
