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
| `apps/api` or `packages/contracts` | `api` → `qa-api-tester` |
| input handling or rendering of user/AI text, **Full flow only** | `adversarial` → `qa-adversarial` |
| `apps/api/src/modules/ai/**` or `features/ai-*` | `ai` → `qa-ai-evaluator` |

Lite flow: only `ui` and/or `api`. Show the chosen runners to the engineer before starting.

## 2. Preconditions
- The app runs locally (`npm run dev`); know the web and API URLs. Not running → ask the engineer to start it.
- Run folder: `.work/<task>/qa/run-<n>/` (next free `n`).

## 3. Checklist
Spawn `qa-planner` with `tasks/<task>.md`, the diff scope, the run folder and the chosen runners. `BLOCKED` (AC missing or untestable) → ask the engineer; never let QA invent scenarios.

## 4. Execute
Spawn one agent per chosen runner with the run folder, URLs and `mode: fresh`. They may run in parallel; each updates only its own steps in `run.json`. An agent returning `BLOCKED` on its first step (app down, MCP missing) → fix the environment with the engineer, respawn with `mode: resume`.

## 5. Verdict — by script, not by judgement
```bash
node .claude/skills/qa-run/scripts/verdict.mjs .work/<task>/qa/run-<n>/run.json
```
- `NO-GO` — a step covering an AC failed and reproduced, or an `S1` finding exists.
- `NOT-VERIFIED` — some AC has no passing step, or a covering step is `BLOCKED` / `NOT-RUN`.
- `GO` — otherwise.
Do not soften or override it.

## 6. Report to the engineer
Verdict · per AC: covered by which steps, result · each FAIL: step, expected vs actual, evidence path, reproduced or flaky · findings outside the checklist by severity · what was not tested and why. The engineer validates the bugs and decides the fixes.

## 7. Retest after fixes
New run folder. Re-run only the steps covering the AC the fix touched, plus a smoke set: the `happy` step of each AC in the task. Same verdict script.

## run.json format
```json
{
  "slug": "task-crud",
  "runners": ["ui", "api"],
  "criteria": [{ "id": "AC-FE-01", "text": "…" }],
  "steps": [{
    "id": "S1", "runner": "ui", "category": "happy", "covers": ["AC-FE-01"],
    "status": "NOT-RUN | PASS | FAIL | BLOCKED", "reproduced": false,
    "evidence": ["shots/S1.png"], "notes": ""
  }],
  "findings": [{ "id": "Q1", "severity": "S1 | S2 | S3 | S4", "step": "S3", "summary": "…" }]
}
```
