# features/ai-daily-plan

> ⚠️ Update policy: if you change this module's purpose, public API, contract or
> invariants, update this file in the same change.

## Purpose
The "Plan my day" action and the plan it shows on the Daily plan page: `ai.planDay` for one member, the order with reasons, the blocked section, the empty / only-blocked / "not in the plan" states. Stores nothing and never changes a task.

## Public API
`index.ts`: only `DailyPlan` (component: `memberId`). The page keys it by the member id.

## Dependencies
`entities/task` (`TaskLink`, status and priority badges), `shared`, `@packages/contract`. Server side: `api/*.server.ts` is imported only by the Server Action.

## Invariants & gotchas
- Segments import one way: `config` <- `lib` <- `api` <- `model` <- `ui`. Outcomes are chosen by error `code`, never by message (`AI_UNAVAILABLE` / `INVALID_AGENT_OUTPUT` are read in `api/*.server.ts`; 404, the rate limit and the validation error come from `callApi`). The trace is dropped on the server; no code or provider text reaches the UI.
- The life of a page session is `DailyPlanSession` (plain class, action injected, unit-tested): one request at a time (`DailyPlanGuard`, flag flipped in the same call), `cancel()` on unmount and when the member changes drops the plan and makes a late answer change nothing. No query cache, no store: the plan lives in the hook's state, so leaving or reloading the page loses it.
- A failure never clears a shown plan (`state.problem` is separate from `state.plan`); the next request clears the failure, and the plan stays until the new one arrives.
- "Not in the plan" is `openCount - order.length - blocked.length` (`DailyPlans.notInPlan`); the contract's refine ties the counts to `status`.
- UI: the action (`Button variant="ai"`) is `aria-disabled`, not `disabled`, so it keeps focus. One always-mounted `role="status"` region announces loading, arrival and the failure (the failure is also visible). Focus moves to the plan heading (`tabIndex -1`) only when `arrivedCount` grows. Titles come from the saved task (a `TaskLink` to the modal), the model's reason / note is plain text (`whitespace-pre-wrap`). The task modal itself is mounted by the page, not here.
- A shown plan is a snapshot: status and priority badges are those at build time and do not follow changes made in the task modal (accepted: the plan is rebuilt on request; a deleted task shows the modal's "not found"). Focus does not move to the heading while a task modal is open (`?task=` in the address); the live region still announces.
