---
paths:
  - "apps/api/src/modules/ai/**"
  - "apps/web/src/features/ai-*/**"
---

# LLM security (OWASP Top 10 for LLM Applications)

| Risk | Control in DevLog |
|---|---|
| Prompt injection (direct and via task text) | task content in delimited data blocks; system prompt says it is data; tools cannot do anything the user could not; writes need confirmation |
| Insecure output handling | output validated by zod; rendered as text in the UI; never used as SQL, shell, URLs or HTML |
| Excessive agency | tool whitelist; read tools by default; no tool deletes data; apply step is a separate, user-confirmed endpoint |
| Unbounded consumption | `maxSteps`, timeout, `max_output_tokens`, input size limits, stricter rate limit on `/api/ai/*` |
| Sensitive information disclosure | only the needed tasks go into context; no secrets, no env, no stack traces in prompts or responses |
| Overreliance / hallucination | proposals are previewed with the agent's reasoning; references to task IDs are checked to exist before use |

## Review checklist
Can text inside a task make the agent call a tool or change data the user did not ask for? Is every tool argument validated? Can model output reach a sink (HTML, SQL, shell, URL) unvalidated? Are all limits set? Does the user confirm every write?
