---
paths:
  - "apps/api/**/*.test.ts"
  - "apps/api/src/**/*.service.ts"
  - "apps/api/src/**/*.repository.ts"
  - "apps/api/src/modules/ai/**"
---

# Backend tests

- Vitest. Tests sit next to the code: `<name>.service.test.ts`, `<name>.repository.test.ts`.
- Unit-test **services** and the **agent runtime**. Dependencies are fakes injected through the constructor:
  - repository → an in-memory fake that `implements` the repository class;
  - `LlmClient` → `FakeLlmClient` with scripted responses (tool calls, final output, invalid output, timeout).
- No network, no real DB, no real OpenAI in service unit tests. Time is injected (clock), never `Date.now()` inside logic under test.
- Each AI agent test covers: happy path, the step limit, invalid structured output (rejected/retried as designed), a tool error, the "needs clarification" branch.
- Test names state behaviour: `it('rejects a subtask list longer than the limit')`.
- **Repository tests on a real SQLite file** (`<name>.repository.test.ts`) where the logic lives in SQL: subqueries (`subtaskCount`), cascades, filters, sorting, paging, search. A fake repository cannot catch a wrong query (a broken subquery passed every service test in 0002 Step 4.1). Each test builds a fresh database in the system temp dir through `DbAdapter` and its migrations, and deletes it afterwards.
- Deferred until after the main work: API/contract tests with supertest, promptfoo evals. HTTP checks of changed routes against the running API run in every task through the `qa-run` skill.
- The implementer writes the tests as part of the phase's definition of done.
