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
- No build step: `exports` points at the TS source, so consumers import it directly. Both consumers resolve extensionless relative imports (api through `tsx`; web through Next, which compiles a TS-source workspace package only when it is listed in `transpilePackages`), so relative imports carry no extension.
- TypeScript settings come from `@packages/tsconfig` (`node.json`, extended by relative path); non-erasable syntax (enums) is allowed because the consumers transpile it, but not `const enum` (`isolatedModules`). Lint rules come from `@packages/eslint-config`; root-level `*.config.ts` files are linted too.
- Import only from the package name, never from `src/` paths.
