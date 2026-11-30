# apps/web

> ⚠️ Update policy: if you change this module's purpose, public API, contract or
> invariants, update this file in the same change.

## Purpose

DevLog frontend: Next.js (App Router) with Feature-Sliced Design, shadcn/ui and Tailwind v4. The browser talks only to the web server (route handlers, Server Actions, RSC); the web server is the only caller of the API. Rules: `.claude/rules/frontend/` (`fsd.md`, `server-client.md`, `ui.md`, `security.md`, `testing.md`).

## Layers

- `apps/web/app/` — Next routing only: thin `layout.tsx` / `page.tsx` importing from `src/`. `pages/README.md` stops Next from reading `src/pages` as the Pages Router.
- `src/` — FSD layers `app` (root layout, global styles, providers), `pages`, `widgets`, `features`, `entities`, `shared`; created when the first code needs them. Dark mode follows the system colour scheme (`prefers-color-scheme`), no switch.
- `components.json` points shadcn at `src/shared/ui`; the engineer runs the CLI, agents do not.

## Required configuration

Read by the web server from the shell or the repo-root `.env` (the shell wins), validated in `next.config.ts` (`build`, `start`) and by `scripts/check-config.ts` (same validator, run with `tsx` before `next dev`, so nothing starts on a bad value): `API_URL` — an `http` URL with a non-default port (not 80) and a loopback host. A missing or invalid value prints the variable and the reason (never the value) and exits with 1. Server code reads it through `src/shared/config` (`readConfig`, server-only). The web app listens on `127.0.0.1`, port 3000 (`PORT` of the shell overrides it; set the port with `PORT`, not `-p`, because the Host rule below reads `PORT`).

## BFF (browser → web server → API)

- Reads: route handlers in `app/api/**/route.ts` — validate input with the contract schema, `callApi`, `respondWith`. Writes and AI: Server Actions in the owning slice's `api/` segment returning `BffResult<Data>` (`{ ok: true, data } | { ok: false, error }`), never throwing. The client reads through `fetchBff` (`src/shared/bff`, client-safe) and parses answers with contract schemas.
- Every API call goes through `callApi` (`src/shared/api`): it builds the client from `API_URL` and sends no `X-Forwarded-For`; nothing is copied from the incoming request. Failures become a `BffFailure` through `ApiFailureMapper`: a fixed message and a stable code (`BAD_REQUEST` with `issues` whose text is the web's own, `NOT_FOUND`, `TOO_MANY_REQUESTS`, `UNAVAILABLE` when the API cannot be reached, `INTERNAL` for everything else). `shared` knows only these generic codes and no entity. Never pass the API's message, body, stack or address on.
- Refusals that are an answer of one entity (member name taken, similar members) are read by the owning feature in a server-only `api/*.server.ts` file with `safe` / `isDefinedError` from the contract client (lint allows `@packages/contract/client` there) and parsed with the contract schema; the Server Action returns them as typed success data (`MemberCreateReply`), so only the parsed member / suggestions reach the browser. A new entity-specific refusal is handled the same way, not added to `shared`.
- No per-user address: Next 16 keeps a browser-sent `x-forwarded-for` (it fills the header only when absent) and does not expose the socket, so a trusted per-user address would need a custom Node server; the engineer chose not to (Decision 2026-11-30, option b). The web server forwards nothing and the API sees its loopback address, so all web users share one API rate-limit bucket (the API's loopback-only trust rule is unchanged). Over the limit the user sees the too-many-requests message.
- Query keys come from `memberKeys`-style factories in the entity; the QueryClient lives in `src/app` (`QueryProvider`). Mutations invalidate `memberKeys.all`.

## Host rule

- `proxy.ts` (next to `app/`) answers 403 to every request whose `Host` is not exactly `127.0.0.1:<port>`, before route handlers, pages and Server Actions, so DNS rebinding cannot go around the API's Host allow-list. The port is `PORT` of the shell (3000 when unset), the same value the server listens on; the check lives in `src/shared/host`, which has no `server-only` (the proxy bundle does not support it). `localhost:<port>` is refused too: open the app at `http://127.0.0.1:<port>`. Started with `-p` instead of `PORT`, every request is refused (fails closed).

## Who am I

- The current member is a view preference, not a security boundary: cookie `devlog-member` = the member id, set by `chooseMemberAction` (`HttpOnly`, `SameSite=Lax`, path `/`, 1 year), read on the server in `RootLayout` through `CurrentMemberCookie`. The browser never reads it.
- The member is rendered on the server: `RootLayout` loads it (`CurrentMemberPrefetch`, `src/app/lib`) into a per-request `QueryClient` under `memberKeys.detail(id)` and hydrates the client cache with `HydrationBoundary`. `useMember` finds it fresh (`staleTime` 30 s), so the first HTML holds the page and the browser sends no member request on load. A cookie the API does not know (404) is treated as nobody chosen; another failure leaves the cache empty and the client asks (and shows retry). Later pages prefetch their own queries the same way.
- `CurrentMemberGate` (`src/app`) shows nothing but the "who are you" screen until the member is known: no cookie, a malformed value, or the API answers 404 for it (both server-rendered). An API failure other than 404 shows an error with retry, not the question. After a choice `useChooseMember` refreshes the route in a transition: `isPending` lasts until the new member is rendered, and the change dialog is keyed by the member id, so it closes only with the new name shown.
- Server components import a slice's `index.ts`: a file that uses a React-only API (`useTransition`, `useRouter`) carries `"use client"`; pure TanStack hook files do not need it. No `server-only` module may sit behind an index that client code imports (the build fails): the cookie reader is a plain helper, not a server-only file; a feature's `*.server.ts` is imported only by its Server Action, never through the index.

## Task list

- `/` (`pages/tasks-page`, widget `task-list`, feature `tasks-filter`, entity `task`). Reads go through `GET /api/tasks` (thin handler: contract list input, `callApi`). The options live in the address (`TaskListOptionsCodec`: defaults leave nothing in it, an invalid value falls back to its default silently) and any filter or sort change starts at page 1 (`TasksFilterRules`).
- "My tasks" is `assignee=mine` in the address and in the browser's request; the browser never sends a member id for it. The route handler resolves it from the `devlog-member` cookie (`TaskListQuery.readRequest`; 400 when there is no member; a member id sent by the browser is a plain filter), the server prefetch does the same. The query key is the input the API receives and has one builder, `TaskListQuery.key`, used by the prefetch and `useTasks`, so `mine` of a viewer and that viewer picked by id share one cache entry.
- The page is a server component: it reads the options from `searchParams`, prefetches the page into a per-request cache under that key and hydrates it (`TasksPrefetch`, `pages/tasks-page/lib`; server-only code stays out of every client-imported index). A page change is a client navigation that re-renders the server page, so it also costs one API tasks request, not two.
- While a page or filter loads, `useTasks` keeps the previous list (`keepPreviousData`); the list is dimmed with `aria-busy` (also during the server navigation, `useTransition`), and the pager with its live region stays mounted so focus is kept.
- Dates: the server and hydration print UTC, then `TaskDate` (client, `useSyncExternalStore`) shows the browser's time zone, with no hydration error. The parent link of a subtask row and the create button are placeholders until Phase 4 (`/tasks/<id>` page, create dialog).

## Invariants & gotchas

- Everything that calls the API lives in `src/shared/api` and starts with `import "server-only"`; a client component importing it fails `next build`. `@packages/contract/client` is imported only there and in a feature's `api/*.server.ts`.
- Lint (`@packages/eslint-config/web`) enforces: `boundaries/dependencies` (downward imports only, no slice-to-slice import in a layer, from outside a slice or a `shared` segment only its `index.ts` — so a server-only entry cannot be bypassed; `next.config.ts` and `scripts/` are outside the checked folders and import the loader directly), `no-restricted-imports` (`@packages/contract/server` and `@orpc/*` nowhere; `@packages/contract/client` outside `src/shared/api`). Boundary checks resolve relative imports only, so the `@/` alias is a lint error everywhere except `src/shared/ui` (generated shadcn code): use relative imports.
- The web server must reach the API over loopback (enforced by the `API_URL` check): the web server's address is the one shared rate-limit bucket.
- `import.meta.dirname` does not exist in bundled server code: path constants for the loader live in `config.paths.ts`, imported only by `next.config.ts` and `scripts/`.
- Importing the npm package `cn` is a lint error (the CLI adds it to generated components): use `src/shared/lib/cn`.
- Unit tests (Vitest) cover pure logic in `model/` and `lib/`, `shared/config`, `shared/api` (error mapper, the call sends no forwarded address), `shared/host`, and server-only files against a stub API; no component rendering. `vitest.config.ts` maps `@/` like tsconfig, because a logic test that imports a slice's `index.ts` reaches generated shadcn code.
- `shared/ui` is the one `shared` segment imported file by file (`shared/ui/button`); every other slice or segment only through its `index.ts`.
- `next-env.d.ts` and `tsconfig.tsbuildinfo` are generated by Next / tsc.
