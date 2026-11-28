---
paths:
  - "apps/web/src/**"
---

# State — where data lives

| Data | Home | Rule |
|---|---|---|
| Server data (tasks, agent results) | TanStack Query | never copied into Zustand or local state |
| UI state (open agent panel, selected task, drafts) | Zustand store in the owning slice's `model/` | no global "app store" in `shared` |
| Filters, sort | URL search params | shareable, survive reload |
| Form input | local component state | until submitted |

## TanStack Query
- Who reads and who writes: `server-client.md`. Queries read through the Next BFF route handlers; mutations call Server Actions.
- Query keys come from a key factory in the entity (`taskKeys.list(filters)`, `taskKeys.detail(id)`) — no ad-hoc arrays. The server prefetch uses the same keys.
- Mutations invalidate or update the exact keys they affect; optimistic updates roll back on error.
- Response types come from the contract.

## Zustand
- One small store per concern, with actions inside the store; components read via selectors.
- Stores hold no server data and no derived data.
- Stores are resettable for tests.
