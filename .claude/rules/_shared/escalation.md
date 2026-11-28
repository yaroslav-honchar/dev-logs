# Escalation — stop and ask

The engineer is the source of truth. When in doubt, ask — a wrong guess costs more than a question.

## Stop when
- a requirement is ambiguous or contradicts another source (task ↔ AC ↔ code ↔ docs);
- the contract does not cover the case you need;
- an architectural decision is needed that no document records;
- you need a new dependency or a change outside the task scope;
- the action is destructive (deleting data or files, rewriting migrations, discarding changes);
- a check fails and the cause is still unclear after one honest analysis.

## Main session
Stop the work. Explain in a few lines: what is unclear, why it blocks, the options, your recommendation. Ask the engineer (AskUserQuestion). Record the answer in the Decisions section of `tasks/<task>.md`.

## Subagents
You cannot ask the engineer. Do not guess and do not fill gaps with assumptions. Return:

```
Status: BLOCKED
Reason: <what exactly is unclear>
Needed: <the information or decision you need>
Options: <options, with your recommendation>
```

Every subagent report starts with `Status: DONE | PARTIAL | BLOCKED`. `PARTIAL` lists what is done and what is not.
