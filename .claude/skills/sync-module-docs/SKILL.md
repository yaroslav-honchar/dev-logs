---
name: sync-module-docs
description: Create or update the short module-level CLAUDE.md files (purpose, public API, dependencies, invariants — no file inventories) so agents always get accurate context for apps/web, apps/api, packages/contracts and their modules. Use when a module is created, when its purpose, public API or invariants change, or when the engineer says "онови доки модулів".
---

# sync-module-docs

Claude Code loads a directory's `CLAUDE.md` when it works in that directory. These files are the agents' first context for a module — stale docs are worse than none.

## Where a module doc belongs
Required: `apps/web/CLAUDE.md`, `apps/api/CLAUDE.md`, `packages/contracts/CLAUDE.md` (also required by `.claude/rules/_shared/contracts.md` when routes or schemas change).
Only for modules with non-obvious invariants: e.g. `apps/api/src/modules/ai/`, `apps/api/src/modules/tasks/`, `apps/web/src/features/ai-*/`. FSD layer docs (`apps/web/src/<layer>/CLAUDE.md`) are optional — add one only when the layer has a rule that is not already in `.claude/rules/frontend/`.
Never in test folders or generated code.

## Template (≤ ~60 lines)
```md
# <module>
> ⚠️ Update policy: if you change this module's purpose, public API, contract or
> invariants, update this file in the same change.

## Purpose        — 1–3 sentences
## Public API     — what other modules may import / call (index.ts exports, routes)
## Dependencies   — what it depends on; who depends on it
## Invariants & gotchas — rules that fail silently if broken
```

## Steps
1. Read the module's files (not just names) and the relevant `.claude/rules/`.
2. Write only what is true now and not obvious from the code. No file trees or lists of functions — they go stale; name a file only when an invariant depends on it.
3. Do not restate rules from `.claude/rules/` — link to them.
4. Add or update the module's row in the "Module docs" table of the root `CLAUDE.md` (main session only — subagents cannot edit the root file; they report the row instead).
5. Report which docs were created / changed and what changed in each.

## Done when
Every item under Public API exists right now — an export in the module's `index.ts` or a route in its router (check with Grep). Planned items are omitted, not described.
