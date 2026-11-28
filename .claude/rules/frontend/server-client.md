---
paths:
  - "apps/web/**"
---

# Server vs client — who does what

Everything shipped to the browser can be read and reverse-engineered. Logic that matters runs on the Next.js server; the browser gets interactive UI and trivial logic only.

```
Browser ──► Next.js server (route handlers, Server Actions, RSC) ──► Express API
```

The browser never talks to Express and never learns its address.

| What | Where | How |
|---|---|---|
| Reads (task list, task, subtasks) | client, TanStack Query | `fetch` to Next route handlers under `app/api/**` (BFF), which call Express through the server API client |
| First render of a page | server | RSC prefetches the same query and passes the cache to TanStack Query via `HydrationBoundary` |
| Writes (create / update / delete) | server | Server Actions; on the client `useMutation({ mutationFn: action })`, then invalidate the affected query keys |
| AI features (prioritize, decompose, create subtasks) | server | Server Actions only |
| UI state (dialogs, previews, agent panel) | client | Zustand / local state (`state.md`) |
| Validation | both | client — only for UX hints; the server (Express contract) is the real check |

## Rules
- The server API client (ts-rest) and everything that imports it are marked `import "server-only"`. A client import of such a module must fail the build.
- The Express URL comes from a server-only env variable (no `NEXT_PUBLIC_` prefix). `NEXT_PUBLIC_*` variables are public — nothing sensitive goes there.
- Route handlers and Server Actions are thin: validate input with the contract schema, call the API, map errors to a safe message. No business rules in the web app.
- No business logic in client components: no scoring, no prompts, no permission decisions — only rendering, interaction state and trivial formatting.
- Server Actions return plain serializable data or a typed error, never raw upstream errors or stack traces.
- Production builds ship without browser source maps (Next default — do not enable `productionBrowserSourceMaps`).
