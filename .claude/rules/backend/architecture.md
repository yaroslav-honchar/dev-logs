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
```

Every file lives in this layout. Nothing else directly in `src/`, no `misc` / `utils` / `temp` / `common` folders. A module or folder that does not exist yet is created when the first code needs it — never place code elsewhere because it is missing.

## Layer responsibilities
| Layer | Does | Never |
|---|---|---|
| router (oRPC implementation of the contract) | map the contract procedure ↔ service call; contract does validation | business rules, DB access |
| service | business rules, orchestration, transactions boundary | know about `req`/`res`, HTTP codes |
| repository | Drizzle queries, row ↔ domain mapping | business rules |

- **Replaceability:** libraries and providers can change. Domain code depends on our own interfaces (`LlmClient`, repository interfaces), and each library sits behind one adapter (OpenAI, Drizzle / `node:sqlite`). Swapping a library touches its adapter only.
- AI agents reach tasks **only through `TasksService`**, never the DB.
- Modules do not import each other's internals; cross-module use goes through the other module's service, exported from its `index.ts`.
- Config is read only through `ConfigService.get(key)` (typed from the zod schema, validated once on creation, so `get` never fails); no `process.env` outside `config/` (only `config.module.ts` reads it to build the source).
- Async errors propagate to the central error handler; no swallowed `catch {}`.
- Update the module's `CLAUDE.md` when its purpose, public API or invariants change.

## Classes, SOLID and dependency injection (NestJS patterns, inversify)
- Services, repositories, adapters (DB, LLM), `ConfigService` and the logger are classes marked `@injectable()`. Each class has one responsibility (S); domain code depends on interfaces, not on libraries (D). Stateless pure helpers may stay functions.
- Dependencies come only through the constructor, each parameter with an explicit `@inject(<token>)` — the reader sees every dependency in the constructor; also `tsx` and Vitest compile with esbuild, which emits no decorator metadata, so type-based injection would not work anyway.
- Tokens: a concrete class is its own token; an interface (`TasksRepository`, `LlmClient`) gets a `Symbol` token in `<name>.tokens.ts`, named entity first (`TASKS_REPOSITORY_TOKEN`).
- Every module (`config`, `db`, `modules/<name>`) exports one inversify `ContainerModule` from `<name>.module.ts` that binds its providers — the equivalent of a Nest module. Providers are singletons unless a module states otherwise.
- `container.ts` is the only composition root: it creates the container and loads the modules. `container.get` is called only in `server.ts` and `app.ts` — never inside a class (no service locator).
- `import "reflect-metadata"` once, first line of `server.ts`. `experimentalDecorators` is on in the api tsconfig.
- Unit tests construct classes directly with fakes (`new TasksService(fakeRepository)`), without the container.
