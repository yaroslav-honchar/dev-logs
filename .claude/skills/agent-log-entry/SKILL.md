---
name: agent-log-entry
description: Append an honest entry to AGENT_LOG.md while it is fresh — which coding agents did what, the prompts that mattered, where an agent was wrong or weak and how it was caught and fixed by hand, and what was deliberately not delegated. Use after each phase or notable moment of the dev-workflow, or when the engineer says "запиши в AGENT_LOG".
---

# agent-log-entry

`AGENT_LOG.md` lives in the repo root and is written in Ukrainian (section and field names as in the file). It is graded on honesty and specifics, not polish. Write it as it happens; reconstructing it at the end loses the real mistakes.

## Sources of facts — never write from memory
- `tasks/<task>.md` — Decisions (what the engineer decided and why);
- `.work/<task>/review/*/triage.md` — valid findings = agent mistakes caught by a reviewer;
- `.work/<task>/**/gate.md` — red gates and what was wrong;
- `BLOCKED` reports from subagents in this session;
- the engineer's manual edits — only what the engineer told you or a diff you actually saw.

## How the sections relate
The four required sections at the top are a summary. Fill or update them at the end from the `## Log` entries; do not add to them with every entry.

## What the log must eventually contain (assignment requirements)
- which coding agents were used and for which tasks;
- 3–5 key prompts (verbatim or faithfully shortened) or links to exported chats;
- at least 2 concrete cases where an agent was wrong or produced a weak solution — how it was noticed and what was rewritten by hand;
- what was deliberately NOT delegated to an agent, and why.

## Entry format (append under `## Журнал`, newest last, at most 10 lines)
```
### <YYYY-MM-DD> — <task id> <short title> ([задача](tasks/<task>.done.md))
- **Агенти:** <who did what in this task, one line>
- **Помилка N:** <what an agent got wrong, how it was caught (review, test, the engineer), how it was fixed — by hand or by an agent on instruction>
- **Ключові промпти:** <the engineer's own words that steered the work, verbatim or faithfully shortened>
- **Рішення інженера з варіантів агента:** <one line; details stay in the task's Decisions>
```
Skip a field when there is nothing notable. Do not restate what the task file already holds (result, decisions, AC) — link it.

## Rules
- Facts only — no praise, no marketing. Wrong is more useful than impressive.
- A mistake is worth logging only if it changed the result or the process; minor review nits are not.
- Never present an agent's fix as a manual rewrite; say who fixed it.
- "Що свідомо не делегувалось" lives in the summary section once, with reasons; mention it in an entry only when something new is added.
- The 3–5 key prompts for the summary are picked from the entries at the end; chat exports (`/export`) can be linked there.
- Credit corrections to who made them (the engineer, a reviewer agent, a test).
- Never put secrets, keys or personal data in the log.
- If `AGENT_LOG.md` does not exist, create it with the four required sections as headings plus `## Журнал`.
- Show the drafted entry to the engineer before writing when it describes the engineer's own decisions or manual changes — you often cannot see what the engineer changed by hand.
- `AGENT_LOG.md` is committed with the phase: add it to the file list in the `pr-manager` brief, otherwise `pr-workflow` stops on an unexpected file.
