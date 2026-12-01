---
paths:
  - "apps/api/**"
---

# Backend architecture (Express)

## Layout — modules, layers inside a module
```
apps/api/src/
  server.ts       process entry: `reflect-metadata`, root container, ConfigService (fail fast), db, listen
  app.ts          Express app factory: security middleware, routers, error handler
  container.ts    composition root: creates the root inversify container and loads every module
  config/         ConfigService (zod-validated env, typed get), config.module.ts, schema/constants/types
  db/             Drizzle schema, node:sqlite adapter + client, migrations/, db.module.ts
  shared/         errors, middleware, logger
  modules/<name>/ <name>.module.ts → <name>.router.ts → <name>.service.ts → <name>.repository.ts, tests, CLAUDE.md
  modules/ai/     llm/ (LlmClient), runtime/ (agent loop), agents/<agent>/, ai.router.ts, ai.module.ts
  seed/           demo data command (`db:seed`): writes only through module services, only into an empty database
```

Every file lives in this layout. Nothing else directly in `src/`, no `misc` / `utils` / `temp` / `common` folders. A module or folder that does not exist yet is created when the first code needs it — never place code elsewhere because it is missing.

## Layer responsibilities
| Layer | Does | Never |
|---|---|---|
| router (oRPC implementation of the contract) | map the contract procedure ↔ service call; contract does validation | business rules, DB access |
| service | business rules, orchestration, transactions boundary | know about `req`/`res`, HTTP codes |
| repository | Drizzle queries, row ↔ domain mapping | business rules |

- **Replaceability:** libraries and providers can change. Each library sits behind one layer of ours, and domain code imports that layer, never the library: oRPC through `@packages/contract/server`, the database through `DbAdapter` and the module's repository class, logging through `LoggerService`, OpenAI through `LlmClient`. Swapping a library touches its layer only.
- **No library names in our names:** files and classes are named by what they are, not by the library inside (`MembersRepository` in `members.repository.ts`, `ContractErrorMapper` — not `DrizzleMembersRepository`, `orpc-error.mapper.ts`).
- **Interfaces only for several real implementations** (`LlmClient`: OpenAI now, another provider later). Otherwise the dependency is the class itself — it is its own inversify token, and test fakes `implements` the class. No interface or token for a single implementation.
- **No unbounded reads on a request path:** never load a whole table (`findAll`) or loop over all rows to answer a request; push filtering, matching and limits into the query (an indexed column, a candidate pre-filter, a `LIMIT`), and cap every list the API returns. An exception (a read that cannot use an index, e.g. substring search) needs the engineer's Decision and its cost bound stated in the module doc's scale section.
- AI agents reach tasks **only through `TasksService`**, never the DB.
- Modules do not import each other's internals; cross-module use goes through the other module's service, exported from its `index.ts`.
- Config is read only through `ConfigService.get(key)` (typed from the zod schema, validated once on creation, so `get` never fails); no `process.env` outside `config/` (only `config.module.ts` reads it to build the source).
- Async errors propagate to the central error handler; no swallowed `catch {}`.
- Update the module's `CLAUDE.md` when its purpose, public API or invariants change.

## Classes, SOLID and dependency injection (NestJS patterns, inversify)
- Services, repositories, adapters (DB, LLM), `ConfigService`, the logger, value objects (`PaginationMeta`) and domain helpers (`MemberNameMatcher`, `ContractErrorMapper`, `LikePattern`, `AlphabetSortKey`) are classes; injectable ones are marked `@injectable()`. Each class has one responsibility (S); domain code depends on our layers, not on libraries (D). A free function is allowed only for a trivial SQL fragment builder or a one-line utility.
- Dependencies come only through the constructor, each parameter with an explicit `@inject(<token>)` — the reader sees every dependency in the constructor; also `tsx` and Vitest compile with esbuild, which emits no decorator metadata, so type-based injection would not work anyway.
- Tokens: a class is its own token; only an interface with several implementations (`LlmClient`) or a non-class value (the config source) gets a `Symbol` token in `<name>.tokens.ts`, named entity first (`LLM_CLIENT_TOKEN`).
- Every module (`config`, `db`, `modules/<name>`) exports one inversify `ContainerModule` from `<name>.module.ts` that binds its providers — the equivalent of a Nest module. Providers are singletons unless a module states otherwise.
- `container.ts` is the only composition root: it creates the container and loads the modules. `container.get` is called only in `server.ts` and `app.ts` — never inside a class (no service locator).
- `import "reflect-metadata"` once, first line of `server.ts`. `experimentalDecorators` is on in the api tsconfig.
- Unit tests construct classes directly with fakes (`new TasksService(fakeRepository)`, `class FakeTasksRepository implements TasksRepository`), without the container.
- Domain errors extend `DomainError` (`shared/errors/domain.error.ts`) with a stable `code` equal to the contract error code and optional `data`; module errors live in `<name>.errors.ts`; `ContractErrorMapper` turns them into the contract's typed errors by `code`, and routers use the one shared wrapper — no per-router copy.

## Code shape (engineer, 2026-12-01; mirrors `frontend/react.md` "Code shape")
- **Blocks in a method or function body, separated by one blank line, in this order:**
  1. reading data — from a repository, a service or the input; a guard (`throw` / early `return`) stays directly under the value it checks, no blank line between them; each "value + guard" pair is its own block;
  2. derived values — `const now = …`, computations, mapping;
  3. the side effect — a write, a model call, logging;
  4. the `return` — its own block when the method has more than one step; a method of one or two lines stays compact.
- The order may differ only when a value depends on another block; never reorder statements just to fit the shape.
- One blank line between class members; constructor first, then public methods, private helpers at the bottom (for new code — existing classes are not reordered).
- A large object literal in an argument: one property per line.
- Tests: arrange / act / assert are separated by one blank line.
- A formatting-only change adds or removes blank lines only: `git diff -w --ignore-blank-lines` over it must be empty.
