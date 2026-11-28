---
paths:
  - "apps/web/**/*.tsx"
  - "apps/web/**/*.css"
---

# UI — shadcn/ui + Tailwind

- UI primitives come from `shared/ui` (shadcn, generated into the repo). Check there before building a new element; extend via props and `className`, do not fork primitives inside features.
- Generating a new shadcn component downloads a package → it goes through the engineer (`dependencies.md`).
- Colors, radius, spacing come from theme tokens (CSS variables / Tailwind theme) — no hardcoded hex/rgb. Dark mode must keep working.
- Layout: simple and dense enough for an engineering tool; no decorative noise.

## Accessibility
- Every input has a label; icon-only buttons have `aria-label`.
- Everything works with the keyboard; focus is visible; dialogs trap and restore focus (Radix does this — do not break it).
- Status and priority are not conveyed by color alone (text or icon too).

## States
Every view that loads data shows loading, empty, error (with retry) and success states. AI actions show progress, the agent's clarifying questions, and a preview before anything is written.
