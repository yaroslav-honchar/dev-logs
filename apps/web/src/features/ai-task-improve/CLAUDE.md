# features/ai-task-improve

> ⚠️ Update policy: if you change this module's purpose, public API, contract or
> invariants, update this file in the same change.

## Purpose
The "Improve task" action: sends the text in a task form's fields to `ai.improveTask`, shows the proposed title and description with Accept / Dismiss. Stores nothing.

## Public API
`TaskImprove` (`index.ts`): a component with the props of `TaskImproveFillerProps` (`entities/task`: the text, `apply`, and `children` that receives `{ action, proposal }`). It is not imported by other features; `app/ui/task-improve-provider.tsx` puts it into the task form's slot.

## Dependencies
`entities/task` (slot props type), `shared`, `@packages/contract`. Server side: `api/task-improve.server.ts` is imported only by the Server Action.

## Invariants & gotchas
- Segments import one way, no cycle: `config` <- `lib` (outcome types and mapper) <- `api` <- `model` <- `ui`. `api` never imports `model`; `model` (the hook) uses `api/task-improve.mutation`.
- Outcomes are chosen by error `code`, never by message; an unknown code is the generic failure. No trace, code or provider text reaches the UI.
- The request's life (one at a time, late answers dropped, a thrown action = `failed`) is `TaskImproveRequest` (`model`, the action injected, unit-tested); the hook is a thin adapter that cancels it on unmount. Every answer goes through `guard.finish(token)`; do not set state from an answer without it.
- The hint names only the conditions that fail (`TaskImproveRules.problems` / `hint`: too short or too long, title or description); all UI words are in `config/`.
- The action is `aria-disabled` (not `disabled`) so the hint stays keyboard-reachable; the click handler must keep its `isOff` check.
- Proposal text is rendered as React text only (agents rules: `.claude/rules/llm/agents.md`, `frontend/security.md`).
