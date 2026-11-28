---
paths:
  - "apps/web/**"
---

# Frontend security

- **No HTML from data.** Never `dangerouslySetInnerHTML`. Task titles, descriptions and **all LLM output** render as text (React escapes it). If markdown rendering is ever needed, it goes through a sanitizing renderer approved by the engineer.
- **No secrets in the client.** Only `NEXT_PUBLIC_*` variables reach the browser, and they are public by definition — never put keys or the Express URL there. The OpenAI key exists only in the Express API; the web app never holds it.
- **Server-only code stays server-only:** modules that call Express are marked `import "server-only"` (`server-client.md`).
- **URLs from data** (links in descriptions, LLM output) are not turned into `href` unless the scheme is `http(s)`; no `javascript:` / `data:`. External links get `rel="noopener noreferrer"`.
- **Untrusted input:** URL search params and API responses are parsed with the contract schemas, not trusted as typed.
- **Writes need intent:** AI-generated changes (subtasks, priorities) are previewed and confirmed by the user before the Server Action that writes them is called.
- No sensitive data in `localStorage`; no logging of API responses to the console in committed code.
