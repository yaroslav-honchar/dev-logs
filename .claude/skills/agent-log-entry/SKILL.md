---
name: agent-log-entry
description: Append an honest entry to AGENT_LOG.md while it is fresh — which coding agents did what, the prompts that mattered, where an agent was wrong or weak and how it was caught and fixed by hand, and what was deliberately not delegated. Use after each phase or notable moment of the dev-workflow, or when the engineer says "запиши в AGENT_LOG".
---

# agent-log-entry

`AGENT_LOG.md` lives in the repo root. It is graded on honesty and specifics, not polish. Write it as it happens; reconstructing it at the end loses the real mistakes.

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

## Entry format (append under `## Log`, newest last)
```
### <YYYY-MM-DD> — <module/phase>: <short title>
- Agents: <main session / subagent names, models>
- Task given: <one or two lines; quote the key prompt if it mattered>
- Result: <what was produced>
- Agent mistake / weakness: <what was wrong, how it was caught (test, review, the engineer)> — or "none"
- Manual change: <what the engineer changed by hand and why> — or "none"
- Not delegated: <what the engineer kept for themselves and why> — or omit
```

## Rules
- Facts only — no praise, no marketing. Wrong is more useful than impressive.
- Credit corrections to who made them (the engineer, a reviewer agent, a test).
- Never put secrets, keys or personal data in the log.
- If `AGENT_LOG.md` does not exist, create it with the four required sections as headings plus `## Log`.
- Show the drafted entry to the engineer before writing when it describes the engineer's own decisions or manual changes — you often cannot see what the engineer changed by hand.
- `AGENT_LOG.md` is committed with the phase: add it to the file list in the `pr-manager` brief, otherwise `pr-workflow` stops on an unexpected file.
