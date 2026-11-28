---
name: merge-conflict-resolution
description: Analyse and resolve git merge conflicts with logic-parity and build-integrity checks, not just marker removal. Use whenever git status shows conflict states (UU, AA, DU, UD, DD) or when asked to check a resolution. pr-manager uses it to analyse and resolve trivial conflicts; logic conflicts are resolved by an implementer.
---

# merge-conflict-resolution

Branches are updated from their base only with `git merge` — never rebase: a rebased pushed branch needs a force push, which is denied.

Rules and failure modes: `.claude/rules/_shared/merge-conflicts.md`. Green `tsc` with no markers proves only that the syntax is fine.

## Who does what
- **pr-manager:** Phase 0, then classify. Trivial (non-overlapping hunks, pure formatting) → resolve, Phase 4, report. Logic → write the Phase 0–1 analysis to the report file and return `Status: BLOCKED`.
- **Implementer:** Phases 1–5 for logic conflicts. Edit the files to the resolved state and report — implementers never `git add` or commit.
- **Commit:** `pr-manager` runs `git add <files>` and the merge commit only after the engineer approved the resolution.
- Never `git merge --abort`, `git checkout --ours/--theirs` or `git restore` on a conflicted file without the engineer's approval — they discard one side or the resolution.

Report file: `.work/<task>/conflicts.md` — the next agent gets it as input.

## Phase 0 — inventory
```bash
git status --porcelain | grep -E '^(UU|AA|DU|UD|DD|AU|UA) '
```
For each conflicted path: `git log --oneline --left-right HEAD...MERGE_HEAD -- <path>` — why each side changed it.
Classify: `UU` → risk of logic drift · `DU/UD/DD` → risk of dangling imports · `AA` → two implementations of one path.
`pnpm-lock.yaml` → do not hand-merge; the engineer regenerates it.

## Phase 1 — merge intent per hunk
- Different concerns → keep both.
- Same concern changed differently → a decision → ask the engineer (file, lines, what each side did, recommendation).
- One side is a superset → take it.
- "Take ours/theirs" wholesale only for files proven to be pure formatting or generated.

## Phase 2 — re-home logic
If a side deleted or moved code that the other side still changed, the incoming behaviour must live in the surviving code or be explicitly rejected by the engineer. `grep` the old symbols to find where they went.

## Phase 3 — parity audit
For every symbol, route, schema field or behaviour either side touched: does it still exist and work the same in the result? Contract fields and AI prompt changes count.

## Phase 4 — build integrity
1. `grep -rn` imports of every deleted/moved file.
2. lint, typecheck, unit tests (scripts from the root `CLAUDE.md`; missing → "not available").
3. Full build of the affected apps (Next build catches what tsc misses).

## Phase 5 — report, never self-approve
Write to `.work/<task>/conflicts.md`, per file: both-ways merges, one-way takes (and the behaviour dropped), deferred decisions, gate/build results. Every doubtful resolution gets an explicit callout for the engineer.
