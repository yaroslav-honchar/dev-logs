---
paths:
  - "apps/api/**"
---

# Backend architecture (Express)

## Layout — modules, layers inside a module
```
apps/api/src/
  app.ts          Express app factory: security middleware, routers, error handler
  server.ts       process entry: env, db, listen
  config/env.ts   zod-validated env, fail fast at startup
  db/             Drizzle schema, node:sqlite adapter + client, migrations/
  shared/         errors, middleware, logger
  modules/<name>/ <name>.router.ts → <name>.service.ts → <name>.repository.ts, tests, CLAUDE.md
  modules/ai/     llm/ (LlmClient), runtime/ (agent loop), agents/<agent>/, ai.router.ts
```

Every file lives in this layout. Nothing else directly in `src/`, no `misc` / `utils` / `temp` / `common` folders. A module or folder that does not exist yet is created when the first code needs it — never place code elsewhere because it is missing.

## Layer responsibilities
| Layer | Does | Never |
|---|---|---|
| router (oRPC implementation of the contract) | map the contract procedure ↔ service call; contract does validation | business rules, DB access |
| service | business rules, orchestration, transactions boundary | know about `req`/`res`, HTTP codes |
| repository | Drizzle queries, row ↔ domain mapping | business rules |

- **Replaceability:** libraries and providers can change. Domain code depends on our own interfaces (`LlmClient`, repository interfaces), and each library sits behind one adapter (OpenAI, Drizzle / `node:sqlite`). Swapping a library touches its adapter only.
- Dependencies are injected through constructors (repository and `LlmClient` interfaces → service). A composition root in `app.ts` wires real implementations; tests pass fakes. No module-level singletons that tests cannot replace.
- AI agents reach tasks **only through `TasksService`**, never the DB.
- Modules do not import each other's internals; cross-module use goes through the other module's service, exported from its `index.ts`.
- Config is read only via `config/env.ts`; no `process.env` elsewhere.
- Async errors propagate to the central error handler; no swallowed `catch {}`.
- Update the module's `CLAUDE.md` when its purpose, public API or invariants change.
