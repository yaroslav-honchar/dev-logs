---
paths:
  - "apps/web/**/*.test.ts"
  - "apps/web/src/**/model/**"
  - "apps/web/src/**/lib/**"
---

# Frontend tests (current phase: unit only)

- Vitest. Tests sit next to the code: `<name>.test.ts`.
- Unit-test **business logic**, not components: pure functions in `model/` and `lib/` (sorting, filtering, mapping, status transitions, URL ↔ filter parsing) and Zustand stores (actions, selectors).
- No rendering, no network in this phase. Stores are reset between tests.
- If logic is hard to test because it lives inside a component, move it to `model/` / `lib/` — do not test it through rendering.
- Test names state behaviour: `it('sorts high priority before low, then newest first')`.
- Deferred until after the main work: component tests (RTL), network-level tests (MSW). Browser checks of changed UI run in every task through the `qa-run` skill.
- The implementer writes the tests as part of the phase's definition of done.
