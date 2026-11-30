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

## Code shape (engineer, 2026-11-30; reference: `apps/web/src/features/member-create/ui/member-create-form.tsx`)
- **Arrow functions:** components, hooks and helpers are `const` arrow functions — `export const TaskRow = ({ task }: TaskRowProps) => { … }`, `export const useTasks = (options: TaskListOptions) => …`. A function declaration only where it is really needed (a Next file convention that requires it, a generator, hoisting a recursive helper). Classes stay classes.
- **Props:** `type <Component>Props = { … }` above the component, never `interface`; a file-private helper component may type its props inline. Destructure props in the signature.
- **One file:** the exported component first, file-private helper components below it.
- **Blocks in a component body, separated by one blank line, in this order:**
  1. data — queries / mutations and values read straight from them (`const mutation = useCreateMember(); const outcome = mutation.data;`);
  2. local state, refs, ids (`useState`, `useRef`, `useId`, values built from them like `hintId`);
  3. derived values (`const trimmedName = name.trim();`);
  4. handlers — each its own block; inside a handler, steps are separated too: compute → set state → guard with an early `return` → the side effect;
  5. the `return` with JSX. No blank lines inside JSX.
- Hooks follow the same order (data, state, derived, handlers, return); helpers and class methods separate their steps the same way.
- The order may differ only when a value depends on another block (state initialised from a derived value, a mutation that uses a transition) or needs data narrowed by an early `return`; never move a hook below an early return or change which hooks run.
