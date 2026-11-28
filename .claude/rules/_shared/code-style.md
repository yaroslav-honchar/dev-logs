---
paths:
  - "apps/**"
  - "packages/**"
---

# Code style (TypeScript)

- **Validate unknown input once, at the boundary that receives it** (HTTP request, LLM output, URL params, env). Pass typed values inward; do not re-check what a schema or type already guarantees.
- **Types:** never `any`. Rely on inference; add explicit types to exports and where inference is unclear. Types of API data come from `packages/contract` (`z.infer`), never re-declared.
- **Functions:** write the main function as the success path; put validation and details in helpers below it. Extract a helper only when it is reused or names a real concept. Inline a value used once.
- **Control flow:** `const` by default; early return or a ternary instead of `else` and reassignment. `map` / `filter` / `flatMap` for transformations; `for…of` for sequential `await` or an early exit.
- **Errors:** catch only where you handle the error — retry, clean up, map to an API error, or contain an optional UI part. Let everything else propagate to the central handler / error boundary. No empty `catch {}`.
- **Imports:** no renamed imports; no `import * as` for project modules; across modules and FSD slices import only the public `index.ts`.
- **Naming:** names say what a thing is or does (`createSubtasks`, `isOverdue`), no abbreviations; booleans read as questions (`is…`, `has…`, `can…`).
- **Comments:** only for constraints and behaviour the code does not make clear. No commented-out code; remove code your change made unused.
- **Shared only when shared:** move code or config into a shared place (`packages/*`, `shared/`, a common module) only when at least two consumers use it now. One consumer → keep it where it is used.
- **Size:** a file holds one concept; split a component or service when it does two unrelated jobs, not by line count.
