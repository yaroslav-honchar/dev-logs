---
name: qa-run
description: Run QA for a DevLog task after its code review — pick the runners from what changed (browser when the UI changed, HTTP requests when the backend changed, adversarial and AI checks when inputs or AI features changed), build the checklist from the AC, execute it, compute the verdict by script and report to the engineer. Use at the testing step of dev-workflow and for retests after fixes.
---

# qa-run

The main session runs this skill and spawns the QA agents. QA agents never fix anything; fixes go through the implementers.

## 1. Pick the runners from the diff
| The task changed… | Runner (agent) |
|---|---|
| anything in `apps/web` that the user sees | `ui` → `qa-ui-tester` |
| `apps/api` or `packages/contract` | `api` → `qa-api-tester` |
| input handling or rendering of user/AI text, **Full flow only** | `adversarial` → `qa-adversarial` |
| `apps/api/src/modules/ai/**` or `features/ai-*` | `ai` → `qa-ai-evaluator` |

Lite flow: only `ui` and/or `api`. Show the chosen runners to the engineer before starting.

## 2. Preconditions
- Each API-facing runner starts its own API instance (free port, temp `DATABASE_PATH`, clean copy or every variable set; never the engineer's database). The `ui` runner needs the web app (`npm run dev`); not running → ask the engineer.
- Run folder: `.work/<task>/qa/run-<n>/` (next free `n`).

## 3. Checklist
Spawn `qa-planner` with `tasks/<task>.md`, the diff scope, the run folder and the chosen runners. `BLOCKED` (AC missing or untestable) → ask the engineer; never let QA invent scenarios.
Before execution, the main session checks the checklist against its coverage table: literal commands, migration baselines, invented expectations, `covers` breadth.

**Paid model calls are budgeted before any run** (engineer, 2026-12-01: the OpenAI balance is small and generated case lists carry extras). For every step or eval set that calls the real model (`ai`, `adversarial`, real-API `api` / `ui` steps), the main session:
- keeps only cases that map to an AC the task has and are not covered by another case — duplicates (several injections testing the same rule), "nice to have" variants and cases already proven by unit tests with the fake model are cut;
- aims at ≤ 10 eval cases per AI feature × 3 runs, and a handful of real calls for `ui` / `api` / `adversarial`;
- counts the real model calls of the whole run (cases × runs × passes, incl. a model comparison) and the expected cost from the model's price, and shows the count to the engineer before starting; a second pass (another model, a retest) is counted again.

## 4. Execute
Spawn one agent per chosen runner with the run folder and `mode: fresh`. They may run in parallel; each writes only `results-<runner>.json`, and the main session merges them into `run.json`:
```bash
node .claude/skills/qa-run/scripts/merge.mjs .work/<task>/qa/run-<n>/
```
`merge.mjs` refusing a results file (unknown, foreign or duplicated step id) means that runner's results do not count: respawn it with the reason; never compute the verdict on an unmerged `run.json`. After the merge, sample at least 25 `PASS` steps against their evidence and check cleanup (`ps` for the API, temp paths from `ENV.txt`). An agent returning `BLOCKED` on its first step (app down, MCP missing) → fix the environment with the engineer, respawn with `mode: resume`.

## 5. Verdict — by script, not by judgement
```bash
node .claude/skills/qa-run/scripts/verdict.mjs .work/<task>/qa/run-<n>/run.json
```
- `NO-GO` — a step covering an AC failed and reproduced, or an `S1` finding exists.
- `NOT-VERIFIED` — some AC has no passing step, or a covering step is `BLOCKED` / `NOT-RUN`.
- `GO` — otherwise.
- `MANUAL` steps and `checklist-suspect` failures never give `GO`: they make the run `NOT-VERIFIED` until the engineer decides.
Do not soften or override it.
- Tooling AC (lint, formatting, typecheck) carry `"proof": "gate"` in `run.json` `criteria` and are checked against the gate output, not by QA steps.
- A runner that refuses to send the attack payloads of the adversarial list (records them BLOCKED without sending) cannot serve as the `adversarial` runner: its steps do not count as run, use `qa-adversarial`.

## 6. Report to the engineer
Verdict · per AC: covered by which steps, result · each FAIL: step, expected vs actual, evidence path, reproduced or flaky · findings outside the checklist by severity · what was not tested and why. The engineer validates the bugs and decides the fixes.

## 7. Retest after fixes
New run folder. Re-run only the steps covering the AC the fix touched, plus a smoke set: one step of each AC in the task (its `happy` step, or its first step when it has none — otherwise the verdict cannot be `GO`). Same verdict script.

## run.json format
```json
{
  "slug": "task-crud",
  "runners": ["ui", "api"],
  "criteria": [{ "id": "AC-FE-01", "text": "…" }],
  "steps": [{
    "id": "S1", "runner": "ui", "category": "happy", "covers": ["AC-FE-01"],
    "status": "NOT-RUN | PASS | FAIL | BLOCKED | MANUAL", "reproduced": false, "checklist-suspect": false,
    "evidence": ["shots/S1.png"], "notes": ""
  }],
  "findings": [{ "id": "Q1", "severity": "S1 | S2 | S3 | S4", "step": "S3", "summary": "…" }]
}
```
