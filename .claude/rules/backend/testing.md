---
paths:
  - "apps/api/**/*.test.ts"
  - "apps/api/src/**/*.service.ts"
  - "apps/api/src/modules/ai/**"
---

# Backend tests (current phase: unit only)

- Vitest. Tests sit next to the code: `<name>.service.test.ts`.
- Unit-test **services** and the **agent runtime**. Dependencies are fakes injected through the constructor:
  - repository → an in-memory fake implementing the repository interface;
  - `LlmClient` → `FakeLlmClient` with scripted responses (tool calls, final output, invalid output, timeout).
- No network, no real DB, no real OpenAI in unit tests. Time is injected (clock), never `Date.now()` inside logic under test.
- Each AI agent test covers: happy path, the step limit, invalid structured output (rejected/retried as designed), a tool error, the "needs clarification" branch.
- Test names state behaviour: `it('rejects a subtask list longer than the limit')`.
- Deferred until after the main work: repository tests on SQLite `:memory:`, API/contract tests with supertest, promptfoo evals. HTTP checks of changed routes against the running API run in every task through the `qa-run` skill.
- The implementer writes the tests as part of the phase's definition of done.
