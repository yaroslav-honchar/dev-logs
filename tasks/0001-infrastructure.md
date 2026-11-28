# Infrastructure: one-command setup and a typed workspace
Flow: Lite

## Goal
A reviewer on a clean machine runs `npm install` and the workspace installs without errors. Every package type-checks, and the shared contract package exists, so the Tasks API and the UI can be built on it. `npm run dev` arrives with the first runnable app (0002).

## Why
The assignment requires a working local start with exactly `npm install && npm run dev`, and an `.env.example` with all variables. Tasks 0002–0006 build on the TypeScript setup and the contract package.

## Scope
- TypeScript setup for the workspace and each package.
- Root commands: install (npm delegates to pnpm), `typecheck`.
- Supported Node versions for the reviewer.
- Contract package skeleton: shared schemas and an empty API contract, importable by web and api.
- `.env.example` with every variable the project will need, without values.
- The Commands section of the root `CLAUDE.md`.
- `README.md` with the setup section: copy `.env.example` to `.env`, fill the required keys (`OPENAI_API_KEY`), then install. The rest of the README comes in 0007.

## Out of scope
- Express server, database, Next.js app (0002, 0003).
- `npm run dev` — nothing to run yet; added with the first app (0002).
- Environment validation — lives in each app's config (api: 0002, web: 0003).
- Lint setup — added together with the first real code.
- Tests — nothing to test yet beyond type-checking.

## Acceptance criteria

### Backend
- **AC-BE-01** — Clean install on a supported Node version
  Given a fresh clone with no installed dependencies, on Node 24 (lowest supported) or Node 26 (development), with npm available and no global pnpm,
  When the reviewer runs `npm install` in the repository root,
  Then the command exits with code 0, all workspace packages get their dependencies, and the lockfile is unchanged afterwards.

- **AC-BE-02** — Install uses the pinned package manager and the lockfile
  Given a fresh clone on a supported Node version,
  When the reviewer runs `npm install`,
  Then the output shows the install was done by pnpm 11.5.3 from the existing lockfile, and the install runs once (it does not start itself again in a loop).

- **AC-BE-03** — Install fails if the lockfile is out of date
  Given a clone where a package's declared dependencies no longer match the lockfile,
  When the reviewer runs `npm install`,
  Then the command exits with a non-zero code and a message saying the lockfile is out of date, and the lockfile is not rewritten.

- **AC-BE-04** — Unsupported Node version is refused clearly
  Given a machine with a Node version below 24 (for example Node 22),
  When the reviewer runs `npm install`,
  Then the command exits with a non-zero code and the output names the required Node version (24 or later), instead of failing later with an unrelated error.

- **AC-BE-05** — Typecheck covers every package and catches errors
  Given an installed workspace,
  When the reviewer runs `npm run typecheck` in the repository root,
  Then the command exits with code 0 and its output shows that the web app, the api app and the contract package were each checked;
  and when one package contains a deliberate type error, the same command exits with a non-zero code and the output names that package and the location of the error.

- **AC-BE-06** — Both apps use the contract package
  Given an installed workspace,
  When the web app and the api app each import the shared schemas and the API contract (which still defines no routes) from the contract package by its package name, and the reviewer runs `npm run typecheck`,
  Then the imports resolve in both apps and typecheck passes.

- **AC-BE-07** — `.env.example` lists every variable
  Given the repository root,
  When the reviewer opens `.env.example`,
  Then it contains exactly the variables recorded in Decisions — `OPENAI_API_KEY`, `API_HOST`, `API_PORT`, `DATABASE_PATH`, `API_URL` — each with a short comment on what it is for, and `API_URL` has no public-to-browser prefix.

- **AC-BE-08** — `.env.example` holds no real values
  Given the repository root,
  When the reviewer opens `.env.example`,
  Then no variable holds a real secret: `OPENAI_API_KEY` is empty or a clear placeholder, and no key, token or password from a real account appears in the file or in the git history.

- **AC-BE-09** — Documented commands are true
  Given the Commands section of the root `CLAUDE.md`,
  When the reviewer runs each command listed there on a fresh clone with a supported Node version,
  Then every command works as described; the section lists the install and `typecheck` commands and the supported Node versions (24 or later), lists no `dev` command or any other command that does not exist yet, and the documented start says to copy `.env.example` to `.env` and fill it before running the app.

- **AC-BE-10** — The README setup section guides a new reviewer
  Given a fresh clone,
  When the reviewer follows the setup section of `README.md`,
  Then it tells them to copy `.env.example` to `.env`, names `OPENAI_API_KEY` as the key they must fill (and says the API will not start without it), and gives the install command and the supported Node versions (24 or later).

## Decisions
- 2026-11-28 — No Docker: the app runs on the host; SQLite through built-in `node:sqlite`, so no native build is needed.
- 2026-11-28 — `npm install` delegates to pnpm with the pinned version (`npx pnpm@11.5.3 install --frozen-lockfile`), guarded against recursion (pnpm runs the root `postinstall` itself), so pnpm's supply-chain policies still apply.
- 2026-11-28 — Node: `.nvmrc` stays 26.13.1 for development; `engines` relaxed to ~~`>=22.13`~~ `>=24` so reviewers on Node 24 LTS can run it. Raised from 22.13 the same day: in 22 `node:sqlite` is still experimental, while in 24 and 26 it is a release candidate (1.2). Types: `@types/node@24`, matching the lowest supported version.
- 2026-11-28 — Contract: ~~ts-rest~~ → oRPC + zod 4 in `packages/contract`, package name `@packages/contract`. ts-rest is unmaintained (last release 634 days ago, peers zod 3 and Express 4). oRPC passed the security check (no open advisories in its 25-package tree at 1.16.2; 4 past advisories all fixed in earlier versions; npm provenance). For a larger long-lived project an own contract layer would remove the single-maintainer dependency.
- 2026-11-28 — Flow: Lite (configs and skeleton only, no logic or risky surface).
- 2026-11-28 — No `dev` command in this task: there is nothing to run yet.
- 2026-11-28 — `.env.example` variables: `OPENAI_API_KEY`, ~~`OPENAI_MODEL`~~, `API_HOST` (`127.0.0.1`), `API_PORT`, `DATABASE_PATH`, `API_URL` (server-only variable of the web app for the BFF, no `NEXT_PUBLIC_` prefix). One root `.env` for both apps.
- 2026-11-28 — A `.env` is mandatory: each app validates its environment at startup and stops with a clear message naming missing or invalid variables (api config service, web config). The documented start is: copy `.env.example` to `.env`, fill it, then `npm install && npm run dev`.
- 2026-11-28 — Manual Node checks: 24 (lowest supported) and 26 (development); the refusal on an older version is checked with 22.20. Network access is assumed; no AC for offline installs.

- 2026-11-28 — AC approved by the engineer.
- 2026-11-28 — `OPENAI_API_KEY` is required: without it the API does not start (fail fast, like every required variable). Runtime provider failures still return 503 `AI_UNAVAILABLE`.
- 2026-11-28 — The setup steps (`cp .env.example .env`, fill `OPENAI_API_KEY`) are documented in `README.md` from this task on.

- 2026-11-28 — `OPENAI_MODEL` removed from env: each AI agent picks its model in code (a stronger model where the task needs it, a cheaper one elsewhere, to control AI API cost). Five variables remain.

- 2026-11-28 — `apps/api/src/index.ts` stays as a temporary stub (it only proves AC-BE-06) until 0002 replaces it with `app.ts` / `server.ts`.

## Open questions

## Result
