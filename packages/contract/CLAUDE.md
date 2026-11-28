# @packages/contract
> ⚠️ Update policy: if you change this module's purpose, public API, contract or
> invariants, update this file in the same change.

## Purpose
Single source of truth for the HTTP API shared by `apps/web` and `apps/api`: zod 4 schemas and the oRPC contract. Rules: `.claude/rules/_shared/contracts.md`.

## Public API
Everything is exported from `src/index.ts`:
- `taskStatusSchema` / `TaskStatus` — `todo | in-progress | done`
- `taskPrioritySchema` / `TaskPriority` — `low | medium | high`
- `contract` — the oRPC contract router; it defines no routes yet

## Dependencies
Depends on `@orpc/contract` and `zod` (4.x). Used by `apps/api` and `apps/web` through `workspace:*`.

## Invariants & gotchas
- zod 4 and oRPC live only at the edges: contract, schemas, routers, API client. Services and domain code use the inferred types.
- Types come from `z.infer`; never re-declare them in an app.
- No build step: `exports` points at the TS source, so consumers import `.ts` directly.
- Source files are compatible with Node type stripping: relative imports carry the `.ts` extension, no enums or other non-erasable syntax (`erasableSyntaxOnly`).
- Import only from the package name, never from `src/` paths.
