# CLAUDE.md

DevLog — a task tracker for engineering teams with in-product AI agents (task decomposition, daily prioritization).
This file holds only what every session needs: commands, invariants, routing. Details live in `.claude/rules/`, skills and module-level `CLAUDE.md` files.

## Commands

Setup: copy `.env.example` to `.env` and fill it (`OPENAI_API_KEY` is required) before running any app.

Requirements: Node `>=24` and pnpm 11 (`npm i -g pnpm@11`) — the repo is a pnpm workspaces monorepo.

```bash
npm install                      # postinstall checks Node >=24 and pnpm, then runs pnpm install --frozen-lockfile (engineer)
pnpm install --frozen-lockfile   # the only install an agent may run
npm run typecheck                # type-check contract, api and web (each package separately, no bail)
```

`dev`, `test` and `lint` are added with the first apps (0002+). No Docker: the app runs on the host (SQLite via built-in `node:sqlite`).
Runtime: Node `>=24` supported, development on 26.13.1 (`.nvmrc`); pnpm 11.5.3 pinned (`packageManager`). pnpm enforces `engines` strictly.

## Repository map

```
apps/web/            Next.js (App Router) + Feature-Sliced Design      → apps/web/CLAUDE.md
apps/api/            Express + SQLite (Drizzle) + AI agents (OpenAI)   → apps/api/CLAUDE.md
packages/contract/  @packages/contract: oRPC contract + zod schemas shared by web/api  → packages/contract/CLAUDE.md
tasks/               one committed file per task: goal, AC, phases, decisions, result (see tasks/README.md)
.claude/             harness: rules, agents, skills, permissions (edited by the main session only)
.mcp.json            Playwright MCP (pinned version) for browser QA
.work/<task>/        working material of a task: gate output, reviews, triage, QA runs (gitignored)
```

## Invariants — never break these

1. **Stop and ask when unsure.** Ambiguity, contradiction, a missing decision, a new dependency, a destructive action or an unexplained failure → stop, explain, ask the engineer. Never fill gaps with assumptions. Protocol: `.claude/rules/_shared/escalation.md`.
2. **Only implementers write code.** The main session orchestrates; reviewers, QA, the analyst and the PR manager do not write code — they write only their reports under `.work/`.
3. **Only the engineer installs packages.** Propose a dependency with the `dependency-vetting` skill. Never edit `pnpm-lock.yaml` or `pnpm-workspace.yaml` by hand.
4. **Only `pr-manager` commits and pushes — and only after the engineer reviewed the change.** Only the engineer merges. No force pushes, no `--no-verify`.
5. **Secrets are never read.** `.env` / `.env.local` are off limits for everyone; use `.env.example`.
6. **Contract first.** Any API change goes contract → backend → frontend (`.claude/rules/_shared/contracts.md`).
7. **Module docs stay true.** Changing a module's purpose, public API, contract or invariants → update that module's `CLAUDE.md` in the same change.
8. **Complexity needs a reason.** Before adding complexity for an unlikely failure, race condition or security case, explain the failure, its probability and its cost in plain words, and wait for the engineer's approval.
9. **Report honestly.** Report changes, the checks you ran with their results, failures, and what the engineer must do. Never claim a check you did not run.
10. **Clean up after yourself.** Temporary files go to the system temp directory and are deleted after use. Start processes on free ports and stop only the processes you started.

## How work flows

Entry point for any task: the `dev-workflow` skill. The main session classifies the task, proposes **Lite** or **Full** flow, and the engineer decides.

- Task state lives in files, because subagents start with a clean context: `tasks/<task>.md` (committed: goal, AC, phases, decisions, result) and `.work/<task>/` (gitignored: gate output, `review/<phase-N|final>/` reports and triage, `qa/run-N/`).
- Every brief to a subagent has five blocks: **role, input (exact files), prohibitions, output format, size limit.**
- Results are checked, not trusted: a claim that drives a decision is verified against a file, a command or a test.
- Review findings are triaged by the implementer (`review-triage` skill); rejected and disputed findings go to the engineer.

## Agents

| Agent | Writes | Does |
|---|---|---|
| `task-analyst` | `tasks/<task>.md` | acceptance criteria and phases — never files or solutions |
| `backend-implementer` | code | `apps/api`, `packages/contract` code + unit tests |
| `frontend-implementer` | code | `apps/web` code + unit tests |
| `prompt-engineer` | code | prompts and evals of in-product AI agents |
| `backend-code-reviewer` | `.work/` | backend + contract review |
| `frontend-code-reviewer` | `.work/` | frontend review (FSD, React, state) |
| `backend-security-reviewer` | `.work/` | Express/DB/API security |
| `frontend-security-reviewer` | `.work/` | XSS, rendering, client secrets |
| `llm-security-reviewer` | `.work/` | prompt injection, tools, excessive agency |
| `finding-verifier` | `.work/` | skeptic for critical/high findings (Full flow only) |
| `pr-manager` | git only | branches, commits, push, PRs, CI, trivial conflicts |
| `qa-planner` | `.work/` | AC → QA checklist and `run.json` |
| `qa-ui-tester` | `.work/` | checklist in the browser (Playwright MCP) when the UI changed |
| `qa-api-tester` | `.work/` | HTTP checks of changed routes when the backend changed |
| `qa-adversarial` | `.work/` | fixed attack list on inputs / AI (Full flow) |
| `qa-ai-evaluator` | `.work/` | AI agents end to end, 3 runs per scenario, invariants by script |

Every subagent answers with `Status: DONE | PARTIAL | BLOCKED` first.

## Safety net

`.claude/settings.json` permissions apply to every session and subagent: reading or editing `.env` / `.env.local`, editing `pnpm-lock.yaml`, `gh pr merge`, force pushes and `npx` / `pnpm dlx` / `pnpx` / `npm exec` are denied; package installs, recursive deletions (`rm -r`, `find -delete`, `rmdir`; a single-file `rm` runs without asking), git commands that discard changes, and edits of `package.json` / `pnpm-workspace.yaml` ask the engineer. Everything else relies on the invariants above. `.claude/**` and this file are edited only by the main session.

## Module docs

The apps, `packages/contract` and modules with non-obvious invariants keep a short `CLAUDE.md` (purpose, public API, dependencies, invariants — no file inventories, they go stale) with an update policy at the top. Claude Code loads it when working in that directory. Create or refresh them with the `sync-module-docs` skill.

| Module | Doc |
|---|---|
| `packages/contract` | `packages/contract/CLAUDE.md` |
| `apps/api` | `apps/api/CLAUDE.md` |
| `apps/web` | `apps/web/CLAUDE.md` |
