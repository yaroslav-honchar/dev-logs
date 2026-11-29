# @packages/contract

> ⚠️ Update policy: if you change this module's purpose, public API, contract or
> invariants, update this file in the same change.

## Purpose

Single source of truth for the HTTP API shared by `apps/web` and `apps/api`: zod 4 schemas and the oRPC contract. Rules: `.claude/rules/_shared/contracts.md`.

## Public API

Two entry points (`exports` in `package.json`); apps never import `@orpc/*` themselves:

- `@packages/contract/server` (`src/server.ts`) — the server side of oRPC for `apps/api` only: `implement`, `OpenAPIHandler`, `ORPCError` (to tell contract errors from unexpected ones), `BodyLimitPlugin` (named re-exports; the plugin makes oRPC answer `PAYLOAD_TOO_LARGE` 413 above `maxBodySize` bytes). `apps/web` must not import it. A `./client` entry (typed client, OpenAPI link) for `apps/web` arrives in 0003.
- `@packages/contract` (`src/index.ts`) — schemas, types and `contract`, usable by both sides:

- `contract` — the oRPC contract router; today `tasks` and `members` (REST via the OpenAPI handler). Tasks: `list` `GET /tasks`, `get` `GET /tasks/{id}`, `create` `POST /tasks` (201), `update` `PATCH /tasks/{id}` (partial), `delete` `DELETE /tasks/{id}` (204, deletes subtasks too). The three `{id}` routes use oRPC `inputStructure: "detailed"`: call shape `{ params: { id } }` for get/delete and `{ params: { id }, body }` for update; the id comes only from the path, the update body has no `id` field. Members: `list` `GET /members` (page options, sort key `name`, search), `get` `GET /members/{id}` (detailed input `{ params: { id } }`, 404 for an unknown id), `create` `POST /members` (201)
- Task: `taskSchema` / `Task`, `taskCreateInputSchema`, `taskUpdateInputSchema` (`{ params, body }`), `taskUpdateBodySchema`, `taskByIdInputSchema` (`{ params }`, get/delete), `taskParamsSchema` (`{ id }`), `taskListInputSchema`, `taskPageSchema`, `taskIdSchema`, types `TaskCreateInput`, `TaskUpdateInput`, `TaskUpdateBody`, `TaskByIdInput`, `TaskListInput`, `TaskPage`, `TaskSortKey`, `taskStatusSchema` (`todo | in-progress | done`), `taskPrioritySchema` (`low | medium | high`), `taskSortKeySchema` (`priority | createdAt`), types `TaskStatus`, `TaskPriority`, limits `TASK_MAX_TITLE_LENGTH` (200) / `TASK_MAX_DESCRIPTION_LENGTH` (5000), defaults `TASK_DEFAULT_STATUS`, `TASK_DEFAULT_PRIORITY`, `TASK_DEFAULT_SORT_KEY`, `TASK_DEFAULT_SORT_ORDER`
- Member: `memberSchema` / `Member`, `memberIdSchema`, `memberCreateInputSchema` (`name` trimmed 1..`MEMBER_MAX_NAME_LENGTH` 40, `confirmSimilar` default `false`), `memberListInputSchema`, `memberParamsSchema` (`{ id }`), `memberByIdInputSchema` (`{ params }`), `memberPageSchema`, `memberSortKeySchema`, defaults `MEMBER_DEFAULT_SORT_KEY` (`name`), `MEMBER_DEFAULT_SORT_ORDER` (`asc`), types `MemberCreateInput`, `MemberByIdInput`, `MemberListInput`, `MemberPage`, `MemberSortKey`
- Assignee: `assigneeId` (member id, nullable) on `taskSchema`; optional and nullable on create (`null` = no assignee); on update a member id or `null` (removes it); the list filter `assigneeId` is a member id or `TASK_UNASSIGNED_FILTER` (`"unassigned"`)
- Shared pagination, reused by every paginated list: `createPaginationOptionsSchema({ sortKeySchema, defaultSortKey, defaultSortOrder })` (page, perPage, sortKey, sortOrder, search), `createPaginationResponseSchema(item)` (`data` + `meta`), `paginationMetaSchema` / `PaginationMeta`, `paginationSortOrderSchema` (`asc | desc`) / `PaginationSortOrder`, `PAGINATION_DEFAULT_PAGE` 1, `PAGINATION_DEFAULT_PER_PAGE` 10, `PAGINATION_MAX_PER_PAGE` 100, `PAGINATION_MAX_SEARCH_LENGTH` 255
- Error codes (typed oRPC errors): `BAD_REQUEST` 400 (input validation, `data.issues` names the field; also an empty update and a sent `parentId` on update), `NOT_FOUND` 404 (unknown task, unknown parent or unknown assignee on create/update; the message says which), `SUBTASK_DEPTH` 409 (create under a subtask), `MEMBER_NAME_TAKEN` 409 (exact duplicate name ignoring case; `data.member` is the existing member), `SIMILAR_MEMBERS` 409 (name within edit distance 2 of existing ones and no confirmation; `data.suggestions` are those members, at most 5, nearest first then alphabet). Transport-level failures are not declared per route: `PAYLOAD_TOO_LARGE` 413 and `INTERNAL_SERVER_ERROR` 500 (written by oRPC), `LENGTH_REQUIRED` 411 (a body sent chunked, without `Content-Length`), `UNSUPPORTED_MEDIA_TYPE` 415 (a body whose `Content-Type` is not `application/json`), `TOO_MANY_REQUESTS` 429 and an unknown route `NOT_FOUND` 404 (written by the API in the same shape), and malformed JSON as `BAD_REQUEST` without `data.issues`. Every error body is `{ defined, code, status, message, data? }`; `defined` is `true` only for the codes declared per route. Unexpected errors are generic (`Internal server error`) — no cause, SQL or stack reaches the client.

## Dependencies

Depends on `@orpc/contract`, `@orpc/server`, `@orpc/openapi` (the last two only behind `./server`) and `zod` (4.x). Used by `apps/api` and `apps/web` through `workspace:*`.

## Invariants & gotchas

- zod 4 and oRPC live only at the edges: contract, schemas, routers, API client. The packages `@orpc/*` are dependencies of this package only, so replacing oRPC touches this package. Services and domain code use the inferred types.
- Types come from `z.infer`; never re-declare them in an app.
- No build step: `exports` points at the TS source, so consumers import it directly. Both consumers resolve extensionless relative imports (api through `tsx`; web through Next, which compiles a TS-source workspace package only when it is listed in `transpilePackages`), so relative imports carry no extension.
- TypeScript settings come from `@packages/tsconfig` (`node.json`, extended by relative path); non-erasable syntax (enums) is allowed because the consumers transpile it, but not `const enum` (`isolatedModules`). Lint rules come from `@packages/eslint-config`; root-level `*.config.ts` files are linted too.
- Import only from the package name, never from `src/` paths.
- Ids (path ids, `parentId`, `assigneeId`) are validated as any UUID (`z.uuid()`), not as v7 — a malformed id is a 400 at the boundary; an unknown well-formed id is a 404 (or an empty list in the list filter). Dates are `z.iso.datetime()`.
- Input schemas strip unknown and server-owned fields (`createdAt`, ...) instead of rejecting them; the update body has no `id` field, so there is nothing to strip there. The one exception: `parentId` on update is a known field that is refused (`z.never()`).
- Page options accept numbers or numeric strings (query strings); an empty or blank `search` becomes `undefined`. Defaults (page 1, perPage 10, status `todo`, priority `medium`, sort) live in the schemas, so the backend receives them filled in.
- A list without `parentId` returns top-level tasks only; the schema cannot express that — it is backend behaviour (`subtaskCount` is in every task).
- Member names are unique ignoring case and surrounding spaces. `confirmSimilar: true` overrides only `SIMILAR_MEMBERS`, never `MEMBER_NAME_TAKEN`. Matching (case-insensitive equality, Levenshtein <= 2) is backend behaviour, not expressible in the schema.
- An assignee filter returns tasks of any level (subtasks keep their own assignee); an unknown member id in the filter is an empty list, not an error. Without it the list stays top-level only.
- `*Input` types are the parsed shape (`z.infer`, defaults filled in). A caller sending a request uses `z.input<typeof …Schema>`.
- Several raw list inputs can mean one request (`"2"` vs `2`, blank search, omitted defaults). Consumers normalise with `…Schema.parse` and key queries on the parsed input.
- `search` is a literal substring match. The schema refuses control characters U+0000–U+001F and U+007F (`PAGINATION_SEARCH_FORBIDDEN_PATTERN`, a 400 naming `search`) and trims it; the backend escapes LIKE wildcards (`%`, `_`, `\`).
- Entities are linked by id (`assigneeId`, `parentId`); never copy another entity's fields (an assignee name) into a task.
- Layout and file roles per entity folder: `.claude/rules/_shared/contracts.md`; names are entity first (`code-style.md`). `contracts/` stays flat; entity-specific errors (`taskSubtaskDepthError`, `memberNameTakenError`, `memberSimilarError`) sit next to their contract, shared ones in `contracts/errors.ts`.
- Defaults are named constants taken from the enums (`TASK_DEFAULT_STATUS = taskStatusSchema.enum.todo`), kept in `<entity>.constants.ts`; the enums live in `<entity>.fields.ts`, which therefore must not import the constants (an import cycle). The "at least one field" check of the update body is derived from its updatable-fields shape, so a new updatable field is covered by adding it there.
- Validation issue paths: on the detailed `{id}` routes they start with `params` / `body` (`["body","title"]`, `["params","id"]`; the empty-update issue is at `["body"]`); compact routes use the field directly (`["title"]`).
- Create takes no `null` parent: omit `parentId` for a top-level task.
- A field bound to a limit lives in `<entity>.inputs.ts`, not `fields.ts` (`constants.ts` imports the enums from `fields.ts`; the reverse import is a cycle). Exports are named only, no `export *`, in `src/index.ts` and folder indexes; see `.claude/rules/_shared/contracts.md`.
