# Tasks

Each file in this folder describes one development task: what is needed, why, and how to check the result. The files are committed, so the history of decisions and acceptance criteria stays visible.

## File name
`NNNN-short-slug.md` — `NNNN` is the next free four-digit number, for example `0003-task-crud-api.md`. The `NNNN-short-slug` part is the task id (`<task>`) used in branch names and in `.work/<task>/`.

## Sections
```
# <title>
Flow: Lite | Full                 — chosen by the engineer
## Goal                           — the user problem and the outcome, 1–3 sentences
## Why
## Scope / Out of scope
## Acceptance criteria            — AC-BE-NN / AC-FE-NN / AC-LLM-NN, Given / When / Then
## Phases                         — Full flow only; behaviour per phase, not files
## Decisions                      — dated, one line each: what the engineer decided and why
## Open questions
## Result                         — filled at the end: what was delivered, QA verdict, known limitations
```

## Rules
- Write in plain words. Describe what the user needs and how to check it — no implementation details (no file names, functions, libraries).
- The main session writes Goal, Why, Scope and Decisions; `task-analyst` writes Acceptance criteria and Phases.
- Working material (gate output, review reports, triage, QA runs) goes to `.work/<task>/`, not here.

## Complete a task
Fill in Result, then rename the file to `NNNN-short-slug.done.md`. Do not delete completed tasks and do not reuse their numbers.
