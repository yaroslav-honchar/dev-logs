---
name: dev-workflow
description: Entry point for any development task in DevLog — validate the task, classify it, propose the Lite or Full flow to the engineer, then orchestrate analyst → implementers → gate → reviews → triage → engineer review → commit → QA. Use whenever the engineer asks to build, change or fix something in apps/ or packages/. Not for questions about the code, harness edits under .claude/, or git-only chores.
---

# dev-workflow — orchestration

The main session runs this skill. It orchestrates and never writes code. Every subagent gets a 5-block brief (role · input files · prohibitions · output format · size limit) and starts with a clean context, so all state lives in files: the committed task file `tasks/<task>.md` (goal, AC, phases, decisions) and working material in `.work/<task>/` (gate output, reviews, triage, QA runs).

## Cost rules (apply to every flow)
- **One session per phase.** State lives in files, so after a phase is committed the engineer starts a new session ("task <id>, phase <N>; state in `tasks/<task>.md` and `.work/<task>/`"). A long main-session context is the largest cost.
- **Briefs name AC IDs and files**, not "read the whole task file"; reports ≤ 30 lines unless the brief says otherwise.
- **One implementer brief per phase** when the phase is small (≤ ~3 steps, one side); otherwise one brief per step, as below.
- **Risk-based review**: the side's code reviewer always; a security reviewer only when the diff touches inputs, routes, queries, config or rendering of user/AI content; the other side's reviewer only when the contract changes; `finding-verifier` only for `critical` findings.
- **Triage of a small review** (≤ ~8 findings, no critical) is done by the main session from the reports, not by a separate agent; the engineer still decides every invalid / needs-decision item.
- **Gate once per phase**, not after every step (implementers run their own checks).
- **QA once per task** with a compact checklist; a retest covers only the changed AC (`qa-run` §7).
- **Proof by risk** (engineer, 2026-11-30): a small visual change (markup, styles, layout, copy) is proven by the gate only (typecheck, lint, test, build) — no implementer browser run; the engineer or the main session looks at it in the running app (Orca). A browser proof by the implementer stays for logic: writes, focus, the address / history, failure handling, request counts.
- **Fewer screenshots**: one scheme and one width unless the change is about the scheme or the layout at a width.
- **Batch UI feedback**: collect the engineer's visual remarks and send them to one implementer in one round, not one agent per remark.
- **Model by work**: a small markup / style change goes to the implementer with `model: sonnet`; logic, architecture and anything touching data or security keeps the default model.
- **Parallel web work**: two agents that build `apps/web` run one after the other (they share `.next`; the engineer's `next dev` holds its lock); start them in parallel only when one of them works on a temp copy.

## 0. Intake
1. Take the next free number and create `tasks/<task>.md` (`<task>` = `NNNN-short-slug`) in the format of `tasks/README.md`: Goal, Why, Scope / Out of scope.
2. Validate: is the goal clear, consistent with the plan and earlier decisions, feasible? Missing context or a contradiction → ask the engineer (escalation). Record answers in the Decisions section.
3. Classify and **propose** a flow; the engineer decides. Write the choice into `Flow:`.

| Signal | Lite | Full |
|---|---|---|
| Sides touched | one (BE or FE) | several, or the contract changes |
| DB migration | no | yes |
| New dependency | no | yes |
| Risky surface (security / LLM) | no | yes |
| Size | ≤ ~5 files, one phase | more than one phase |
| Requirements | AC obvious | need clarification |

Any Full signal → propose Full.

## Full flow
1. **AC** — brief `task-analyst` → it fills Acceptance criteria and Phases in `tasks/<task>.md`.
2. **Validate AC** — compare with the goal and decisions. Contradictions, gaps, gold-plating → engineer. The engineer approves the AC and phases before implementation starts.
   **Dependencies** — list the packages the task needs that are not installed yet. For each one run `dependency-vetting`, show the card, and wait until the engineer has installed it (then `pnpm audit`). Implementation starts only with every known dependency in place.
   **Branch** — once the task is validated and the AC approved, brief `pr-manager` to create the task branch `<type>/<task>` from `main` (`pr-workflow` → Create the task branch). Implementers start only on that branch; never implement on `main`.
3. **Phase 0 — contract** (only if the API changes): `backend-implementer` changes `packages/contract` → both `backend-code-reviewer` and `frontend-code-reviewer` review it for their side → engineer approves. Only then BE and FE phases (they may run in parallel).
4. **Phase N — implement, step by step**: each phase is split into short steps (each with its AC IDs). Brief the implementer for the side (`backend-implementer`, `frontend-implementer`, `prompt-engineer` for prompts) with **one step at a time**; after each step show the engineer what changed and the checks run, and wait for the go before the next step.
5. **Gate** (deterministic): run **each check separately** for every affected package — the `typecheck`, `lint`, `test` scripts listed in the root `CLAUDE.md` Commands — never one combined command, so it is clear what failed. A script that does not exist yet → record "not available"; never invent a command. Record each result (command, exit code, failing lines) in `.work/<task>/phase-N/gate.md` (Lite: `.work/<task>/gate.md`). Any red → back to the implementer; never review a red phase. Never report a check as passed that was not run. Checks that need a clean copy of the repo (fresh `npm install`, lockfile unchanged) run once at the end of the phase, not after every step.
6. **Review after every phase** (mandatory in Full) — reports go to `.work/<task>/review/phase-<N>/`:
   - the side's code reviewer;
   - + `backend-security-reviewer` / `frontend-security-reviewer` when the diff touches inputs, routes, queries, config, rendering of user/AI content;
   - + `llm-security-reviewer` when the diff touches `modules/ai/**` or `features/ai-*`;
   - + `finding-verifier`, one spawn per `critical` finding (a `high` one only when the engineer asks).
7. **Triage** — the implementer triages every finding with `review-triage`. `valid` → fixed. `invalid` / `needs-decision` → shown to the engineer: the finding in one line + the reason in one line; the engineer decides. After each fix round, **ask the engineer whether to run another review** — no automatic review→fix loops.
8. **Engineer review** of the phase (can overlap with 7). Present: `git diff --stat`, the AC IDs delivered, the gate result, open triage items (invalid / needs-decision). If an implementer reported a new or changed module doc, update its row in the "Module docs" table of the root `CLAUDE.md`. Then draft the commit message (with the attribution trailer), get the engineer's approval, save it to `.work/<task>/commit-msg.txt` → `pr-manager` commits it.
9. **AGENT_LOG** — run `agent-log-entry` while it is fresh (prompts that mattered, agent mistakes, manual fixes).
10. Next phase → step 4.
11. **Full review** of everything the task changed (per side) → reports in `.work/<task>/review/final/` → same triage loop. Its fixes go through engineer review into a separate commit — never amend an earlier one.
12. **Testing** — unit tests are part of every phase. Then the `qa-run` skill: browser (`qa-ui-tester`) when the UI changed, HTTP requests (`qa-api-tester`) when the backend changed, plus `qa-adversarial` / `qa-ai-evaluator` when inputs or AI features changed. Report to the engineer; explain bugs; the engineer validates them and directs the fixes.
13. **Fix → retest** with `qa-run` step 7: the steps covering the affected AC + the smoke set.
14. **Engineer's manual test** → draft the PR body, get the engineer's approval, save it to `.work/<task>/pr-body.md` → `pr-manager` opens/updates the PR → the engineer merges.
15. **Close the task** — fill Result in `tasks/<task>.md` (delivered AC, QA verdict, known limitations) and rename it to `NNNN-short-slug.done.md`; `pr-manager` commits it.

## Lite flow
When the engineer asks for it, split the implementation into short steps (each with its AC IDs and one implementer) and stop after each step: show what changed and the checks run, wait for the engineer's go.

Intake → `task-analyst` (short AC, no phases) → engineer approves the AC → task branch (`pr-manager`, as in Full step 2) → implementer → gate → one code reviewer (+ the matching security reviewer only for a risky surface) → triage → engineer review → `pr-manager` → `qa-run` (browser if the UI changed, HTTP requests if the backend changed) → fixes and retest → `agent-log-entry` → close the task (Result + `.done.md`).

## Stop conditions (any step)
A subagent returns `BLOCKED` → relay to the engineer with options; do not redo its work yourself. `BLOCKED` with `Needed: dependency` (one missed at step 2) → run `dependency-vetting`, show the card, wait for the engineer to install it, then brief the agent again. A claim that drives a decision → verify it (file, command, test) before acting. A reviewer or agent proposes extra complexity for an unlikely case → explain the failure, its probability and its cost to the engineer first, and wait for approval.
