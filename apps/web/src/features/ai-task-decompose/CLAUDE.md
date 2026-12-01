# features/ai-task-decompose

> ⚠️ Update policy: if you change this module's purpose, public API, contract or
> invariants, update this file in the same change.

## Purpose
Data and state of "split a task into subtasks" in the task's modal: `ai.decomposeTask` (one of three outcomes), an editable proposal list, and `tasks.createSubtasks` on accept. Stores nothing and never changes the task's own fields. The UI (`ui/`) is the action plus the outcome blocks, used by the task modal's subtasks section.

## Public API
`index.ts`: only `TaskDecompose` (component: `taskId`, `headingId` to focus after a successful accept, `children({ action, blocks })` render prop). The hook, state and item helpers are internal to the slice.

## Dependencies
`entities/task` (`taskKeys`), `shared`, `@packages/contract`. Server side: `api/*.server.ts` is imported only by the Server Actions.

## Invariants & gotchas
- Segments import one way: `config` <- `lib` <- `api` <- `model`. Outcomes are chosen by error `code`, never by message; `SUBTASK_DEPTH` is read in `api/*.server.ts` (the BFF does not forward it). No trace, code or provider text reaches the UI.
- The life of a modal session is `TaskDecomposeSession` (plain class, actions injected, unit-tested): one request at a time shared by decompose and accept (`TaskDecomposeGuard`, flag flipped in the same call), late answers dropped after `cancel()`. The hook cancels on unmount and when `taskId` changes, so nothing outlives the modal.
- A failure never clears a shown list: the list and every edit stay (`state.problem` is separate from `state.result`). A failed accept message goes away when the list is edited.
- Proposals have stable client keys (`proposal-N`), never array indexes; the accordion's open state is the UI's, not the model's. Item validation is the contract's `taskSubtaskCreateItemSchema`; the accept payload is built only from valid items, trimmed, in list order.
- A create that succeeded (or answered unreadably) invalidates every `taskKeys.all` query: board, lists, the task and its subtasks.
- Focus moves to the heading only when `state.createdCount` grows (the session says "created"), never by inferring from other flags. Close of an outcome block is `aria-disabled` while a decompose runs. The render prop re-renders on every keystroke, so the widget memoises its static parts and the proposal rows are `memo` with stable handlers from the hook.
- UI: the action is `aria-disabled` (keeps focus; the click handler keeps its `isOff` check) while loading, accepting or a list is shown. The accordion is a button with `aria-expanded` / `aria-controls` (no shadcn accordion exists); its open state is local to the item. While accepting, the list is a disabled `fieldset`. All UI words are in `config/`; model and AI text render as React text only.
