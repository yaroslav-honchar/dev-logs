# @devlog/api

> ⚠️ Update policy: if you change this module's purpose, public API, contract or
> invariants, update this file in the same change.

## Purpose

The DevLog backend: an Express 5 app that serves the `@packages/contract` API (tasks, team members, assignees) from a local SQLite file. Only the web server (BFF) calls it; the AI agents arrive in later tasks. Rules: `.claude/rules/backend/*.md` and `.claude/rules/_shared/*.md` — this file does not repeat them.

## Public API

HTTP only, implemented from the contract (nothing is exported to other packages). Body, query and error shapes are in `packages/contract/CLAUDE.md`.

| Procedure | Method and path | Notes |
|---|---|---|
| `tasks.list` | `GET /tasks` | page, sort (`priority`, `createdAt`), `status`, `parentId`, `assigneeId`, `createdFrom`, `search` |
| `tasks.get` | `GET /tasks/{id}` | |
| `tasks.create` | `POST /tasks` | 201 |
| `tasks.update` | `PATCH /tasks/{id}` | partial |
| `tasks.delete` | `DELETE /tasks/{id}` | 204, subtasks go too |
| `members.list` | `GET /members` | page, search, alphabet order |
| `members.get` | `GET /members/{id}` | |
| `members.create` | `POST /members` | 201, duplicate and similar-name checks |

Every other route answers a JSON 404. Scripts: `dev` (tsx watch), `typecheck`, `lint`, `lint:fix`, `test`, `db:generate`, `db:seed` (root `npm run db:seed`: demo data, see Startup).

## Dependencies

- Our layers (`src/`): `config` (zod-validated env), `db` (SQLite adapter, schema, migrations, text folding, sort key), `modules/<tasks|members>` (router, service, repository), `shared/` (`errors`, `logger`, `middleware`, `clock`, `pagination`). Composition root: `container.ts` loads one `ContainerModule` per module; `server.ts` starts it.
- Libraries behind those layers: `express` 5, `express-rate-limit`, `helmet`, `pino` + `pino-http`, `inversify` (DI), `drizzle-orm` (sqlite-proxy over `node:sqlite`; `drizzle-kit` generates migrations), `uuid` (`v7` ids), `zod`, `@packages/contract` (oRPC reached only through `@packages/contract/server`).
- Used by: `apps/web` server side (BFF) over HTTP.

## Invariants & gotchas

Startup and configuration
- Local interface only: `API_HOST` defaults to `127.0.0.1` in `.env.example`; the API has no auth, so it must never listen on a public address.
- Required configuration, fail fast: `OPENAI_API_KEY`, `API_HOST` (a concrete address: an unspecified one is refused by its parsed value in any spelling — `0.0.0.0`, `0`, `::`, `::0`, `0:0:0:0:0:0:0:0`, `[::]` — because the `Host` allow-list could never match them), `API_PORT` (1024-65535), `DATABASE_PATH` (relative to the repo root) are validated by `ConfigService` at start. A missing or invalid value prints every problem to stderr and exits 1; there are no silent defaults. Other startup failures are logged and exit 1.
- Migrations run at startup, before the server listens, through `DbAdapter.migrate()`: `foreign_keys` is OFF outside the transaction (SQLite ignores the pragma inside one), `foreign_key_check` runs before COMMIT, and ON is restored in `finally`. A drizzle table-recreate would otherwise wipe subtasks and assignments. Never run migrations from drizzle-kit directly: `0002` calls the registered `fold_text` function and works only through the adapter.
- A unique-constraint failure during migration (recognised by the SQLite error code) makes the adapter, after the rollback, look for stored members equal under `fold_text(trim(name))`. If it finds any it throws `MemberNameConflictError` (`db/db.errors.ts`, code `MEMBER_NAME_CONFLICT`, `data` = id groups and member count, never names); `server.ts` exits 1 with the database unchanged. Its one `API failed to start` entry adds the `data` of any `DomainError` that carries one, under the key `data` (so domain error `data` must never hold user text). No automatic rename or merge: the engineer fixes the rows. With no conflicts found the original error propagates.
- Demo seed (`src/seed/`, `npm run db:seed`): runs only on an empty database (no member and no task; otherwise it prints "database is not empty, nothing seeded" and exits 0) and writes only through `MembersService` / `TasksService` (it includes blocked tasks, one a subtask, and tasks and subtasks with and without an estimate), with a stepping `Clock` (1 h per write, the last write at the moment of the run) so `createdAt` differs and every row is from the last ~2 days. The services cannot share one transaction, so the first failure stops the run with exit 1 and leaves the rows already written (delete the database file to retry). `npm run dev` never seeds.
- The adapter holds one connection: no `db.batch` (the proxy client throws), use `db.transaction`, and await no unrelated work between BEGIN and COMMIT. A missing row on update/delete is found with `.returning()` or a select first.

Data rules (schema, checked by the database)
- One level of subtasks: creating under a subtask is `SUBTASK_DEPTH` 409 (service rule); a parent never gets a parent.
- Cascade delete: `tasks.parent_id` is `ON DELETE CASCADE`, so deleting a task deletes its subtasks.
- Assignee set null: `tasks.assignee_id` is `ON DELETE SET NULL`, so removing a member would unassign, not delete, tasks. Members are not deletable through the API today; this is a schema rule only.
- `tasks.status` / `priority` have CHECK constraints built from the contract enums; adding a status (`blocked`, migration `0003`) recreates the table, so the adapter's migrate rules above apply. `tasks.estimate_minutes` is a nullable integer (whole minutes, `null` = no estimate); its 1 … 124800 range is checked by the contract and also by the `tasks_estimate_check` CHECK, built from the contract constants. An update that does not send `estimateMinutes` leaves it alone, `null` clears it. A migration that both adds a column and recreates the table is generated in one step with drizzle-kit copying the new column from the old table, which fails: remove the new column from the generated `INSERT … SELECT` by hand (migration `0003` is an example) and keep journal, snapshot and SQL consistent.

Architecture
- Classes with explicit `@inject(Class)` on every constructor parameter (no decorator metadata); no interface or token for a single implementation (repositories and services are plain classes), except `Clock` (`shared/clock`): time is injected so tests control it. One `ContainerModule` per module/folder, wired only in `container.ts`; services never see Express or oRPC.
- A library is used only through our layer: drizzle only in `db/` and repositories, oRPC only via `@packages/contract/server` (no `@orpc/*` import in `apps/api`), pino only in `LoggerService` and the request logger (`pino-http`), env only in `ConfigService`.
- Contract errors are told apart by `code` (`ContractErrorMapper` turns domain errors into declared oRPC errors); the web side must never branch on messages.
- Error logging is safe: `ErrorLogSerializer` writes error class name, codes and stack frames only — never the message, SQL, parameters or any user text. One error entry per unexpected failure (carries `requestId`, the id of the request log line); contract errors below 500 are not logged as errors. Clients get a generic `Internal server error`.
- Text matching is folded in one place: `foldText` (`db/db.text-fold.ts`) lower-cases every Unicode letter and makes the apostrophes `'`, `’`, `ʼ` one character. It is used by search (SQL function `fold_text` on both sides of a LIKE) and by member names (`name_normalized`, unique). Do not use SQLite `lower()` for user text: it folds ASCII only.
- Member list order: space, hyphen and the three apostrophes first, then Ukrainian letters, then Latin letters, then every other character (digits included, so `7even` comes after `Anna`) by code point, by the SQL function `alphabet_sort_key` (`db/db.sort-key.ts`, `DB_SORT_ALPHABET`); `node:sqlite` has no collation API. Ties are broken by id. Search escapes `%`, `_`, `\` (`LikePattern`).
- A task read (list page or single) joins the assignee's member name and the parent's title in the same query (left joins on `members` and an alias of `tasks`; one data query plus one count per list page, no query per task) and returns `assignee: { id, name } | null`, `parent: { id, title } | null`; only ids are stored, so a rename shows at once. A stored id whose joined name or title is missing (a broken link, impossible with foreign keys on) throws an error naming the task id, so the client gets a generic 500 instead of an empty name. Services keep working with ids on input (`NewTask`, `TaskChanges`).
- A list without `parentId` returns top-level tasks only; an assignee filter returns tasks of any level.
- `subtaskDoneCount` (status `done` only; a `blocked` subtask is not done) is a second correlated subquery next to `subtaskCount` in the same read (no query per task, nothing stored): both count all direct subtasks of the row, unaffected by the list options and by `createdFrom`.
- `createdFrom` filters the row's own `created_at` (inclusive, tasks and subtasks alike, combined with every other option; the page total counts only the filtered rows). `created_at` is UTC ISO text with milliseconds (`Date.toISOString()`), so the repository converts the option (offset allowed) to that shape and compares text; `tasks_created_at_idx` serves the range, no migration. Sub-millisecond digits in the option are cut by the conversion.
- Code that lives in SQL (subquery, sort key, folding, migrations) is tested against a real temporary SQLite file, not a fake repository.

Transport
- Order in `app.ts`: request log, helmet headers, `RequestOriginMiddleware`, rate limit (100 requests per minute per address, all routes), `RequestGuardMiddleware`, oRPC (body limit 100 KB, no `express.json()`), JSON 404, error handler. Unknown routes, 403, 411, 413, 415, 429 and 500 share the contract error shape; the codes and statuses of the transport ones come from `ERROR_TRANSPORT` in `@packages/contract`, the messages from `errors.constants.ts`.
- `RequestGuardMiddleware` looks at headers only and never reads the body. Any `Transfer-Encoding` (a chunked body) is `LENGTH_REQUIRED` 411: oRPC's body limit throws from a stream listener on a chunked body above 100 KB, which would end the process. A body (`Content-Length` > 0) whose `Content-Type` is not `application/json` (the media type is compared ignoring case, `charset` and other parameters are fine) is `UNSUPPORTED_MEDIA_TYPE` 415; for a request that passes, the guard sets the media type lower-case on the request headers (parameters untouched), because oRPC compares it case-sensitively and would otherwise parse `APPLICATION/JSON` as a blob: a form or `text/plain` is what a page on another site can send without a preflight. There is no CORS: no `Access-Control-Allow-Origin` is ever sent.
- Requests Node's parser rejects before Express (Transfer-Encoding with Content-Length, bad or duplicate Content-Length, extra body bytes) go to `ClientErrorHandler` (`clientError` event, attached in `server.ts`): a fixed 400 `BAD_REQUEST` in the contract shape with the security headers, then the socket is closed.
- The web server must call the API at exactly `http://<API_HOST>:<API_PORT>` (see the `Host` rule below), send buffered bodies with a length and `Content-Type: application/json` (`createApiClient` from `@packages/contract/client` does), and never pipe the incoming request stream to the API.
- The oRPC context is `ApiContext` (`requestId`, `shared/errors/errors.types.ts`); routers are built with `.$context<ApiContext>()`.
- `Host` allow-list and cross-site check (`RequestOriginMiddleware`, 403 `FORBIDDEN` in the contract error shape): a request whose `Host` is not exactly the configured `API_HOST:API_PORT` (compared in lower case, IPv6 in brackets, no default-port shortcut, no `localhost` alias) gets 403 `FORBIDDEN`; so does a request with an `Origin` other than `http://<that address>` or `Sec-Fetch-Site: cross-site`, for every method, before any route runs. Requests with neither header (curl, the web server) are served; `same-origin`, `same-site`, `none` are served. It sits before the rate limit so refused requests do not use up the limit of the address the web server calls from; the log and helmet come before it, so a refusal is logged and carries the security headers. Tests start the app through `TestApp` (`shared/testing`), which builds the real `createContainer()` with a temporary database and rebinds the config source so `API_PORT` is the port it listens on.
- Rate limit and the forwarded address: `app.ts` sets `trust proxy` to `loopback` (`FORWARDED_ADDRESS_TRUST`). From 127.0.0.1 / ::1 (the web server) the limit counts the right-most non-loopback address of `X-Forwarded-For` (the one the web server added; loopback entries at the right end are skipped); from any other address the header is ignored and the connection's own address is counted. No header means the connection's address. Never loosen the rule (`true`, a hop count): the API has no auth, and a foreign caller could then pick its own limit key. The web server must overwrite the header, never pass the browser's. The web server must also reach the API over loopback (`API_HOST` is `127.0.0.1` or `::1`): from a non-loopback address the header is ignored and all users share one bucket of 100 requests per minute.

## Scale: what grows with the data

Team-size assumption: up to a few thousand tasks and members (decision of 2026-11-29). No auth and no per-entity quota, so a caller can create rows without limit; the rate limit caps requests per minute, not the cost of one request.

- Task search reads every row it searches. `fold_text(title) LIKE …` and `fold_text(description) LIKE …` run a JavaScript function per row, once for the page and once for the count, and `node:sqlite` is synchronous, so a search blocks every other request while it runs. Measured in the phase 4 security review (finding SEC-S1): 126 ms for 2000 tasks with 5000-character descriptions, against 10 ms for the same list without search; linear scaling gives about 6 s per search at 100k tasks. Without search the list is paged, but not served from an index: the sort runs over every matching row (a temporary B-tree), and the joins and the two subtask-count subqueries (`subtaskCount`, `subtaskDoneCount`, served by `tasks_parent_id_idx`) run per row; measured in the phase 0 review of task 0003: about 5 ms at 10k tasks and 50 ms at 100k, roughly 40% more than the same list before the joins.
- The member name check compares every member whose normalised name length is within ±2 of the new name's (`members_name_length_idx`), with Levenshtein and no cap on the candidates: a cap could miss a real match. Short names have many candidates; the answer lists at most 5 suggestions, so the response stays small. Measured before the length filter existed: 34 ms per create at 3000 members. The member list sorts by a per-row JS function (`alphabet_sort_key`) on every list request.
- Revisit when a team reaches tens of thousands of tasks or members, or when a search takes more than about 100 ms: store a folded, searchable column written by the service (or SQLite FTS) for tasks, a stored sort key for members, and move the similar-name check off the request path or bound it.
