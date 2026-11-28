---
paths:
  - "apps/web/**/*.tsx"
  - "apps/web/**/*.ts"
---

# React and Next.js

## Server vs client components
- Default to Server Components. Add `"use client"` only to the smallest component that needs state, effects, event handlers or browser APIs — never to a whole page or layout just to be safe.
- Reads on the client go through TanStack Query to the Next BFF route handlers; writes and AI go through Server Actions. Full split: `server-client.md`.

## Re-renders
- Keep state as low as possible; lift it only when two siblings need it.
- Zustand: subscribe with a selector (`useStore(s => s.x)`), never the whole store. Select primitives or use `useShallow` for objects.
- Derived values are computed during render (or `useMemo` when measurably expensive) — never synced into state with `useEffect`.
- `useMemo` / `useCallback` / `memo` only where they prevent a real re-render chain (props to a memoized child, a dependency of an effect), not by default.
- Lists use stable keys (`task.id`), never array indexes.
- Do not create objects/functions inline as props of memoized children.

## Effects
- `useEffect` only to sync with an external system (subscriptions, DOM APIs). Not for data fetching (TanStack Query), not for derived state, not for reacting to user events (use the handler).
- Every effect with a subscription returns a cleanup.

## Components
- Small, single-purpose; logic in hooks or `model/`. Props typed explicitly; no `any`.
- Every async UI handles loading, empty, error and success states.
