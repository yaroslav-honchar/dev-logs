---
paths:
  - "apps/web/**"
---

# Feature-Sliced Design (classic)

`apps/web/app/` is Next.js routing only — thin `page.tsx` / `layout.tsx` that import from `src/pages` and `src/app`. FSD layers live in `apps/web/src/`. `apps/web/pages/README.md` keeps Next from treating `src/pages` as the Pages Router.

| Layer | Holds | DevLog examples | Never holds |
|---|---|---|---|
| `app` | app init | providers (QueryClient, theme), global styles | business logic, page UI |
| `pages` | page composition from widgets | `tasks-page`, `task-details-page` | own business logic, direct requests |
| `widgets` | self-contained UI blocks built from features/entities | `task-list`, `task-details-panel`, `ai-daily-plan-panel` | imports from other widgets |
| `features` | a user action with business value | `task-create`, `task-edit`, `task-delete`, `task-change-status`, `tasks-filter`, `ai-decompose-task`, `ai-prioritize-day` | plain entity display |
| `entities` | business entity: model, queries, base UI | `task` (types from contracts, query keys, `useTasks`, server prefetch, `TaskCard`, `StatusBadge`) | user actions (delete buttons, forms) |
| `shared` | infrastructure without business knowledge | `ui/` (shadcn), `api/` (server-only oRPC client, BFF fetch helper, queryClient), `lib/`, `config/` | any mention of "task" or "agent" |

Server Actions of a feature live in its `api/` segment (`actions.ts` with `"use server"`). BFF route handlers live in `apps/web/app/api/**/route.ts` and stay thin: they import from slices' public API. Server/client split: `server-client.md`.

Subtasks are tasks with `parentId` — part of the `task` entity, not a separate entity.

## Segments of a slice
`ui/` · `model/` (Zustand store, state hooks, pure business logic) · `api/` (queries, mutations) · `lib/` (pure helpers) · `config/` · `index.ts` (public API).

## Import rules
1. Only downward: `app → pages → widgets → features → entities → shared`.
2. Slices of the same layer never import each other.
3. From outside a slice, import only its `index.ts` — no deep paths.
4. Business logic that unit tests need lives in `model/` / `lib/` as pure functions, not inside components.

## Every file lives in a layer
- All code in `apps/web/src/` sits in a layer → slice → segment (`shared` has segments without slices). Nothing directly in `src/`, no `misc` / `utils` / `temp` / `common` folders, no "temporary" files outside the structure.
- A layer or slice that does not exist yet is **created** when the first code needs it (with its `index.ts`). Never place code elsewhere just because the right layer is missing.
- `apps/web/app/` holds only Next.js routing files.

When unsure where something belongs: does it carry a user action → feature; describe a business thing → entity; only infrastructure → shared. Still unsure → escalate.
