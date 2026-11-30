# Tracker UI: tasks, subtasks and team members in the browser
Flow: Full

## Goal
A team member opens DevLog in the browser, picks who they are, and manages the team's tasks: sees the list with filters by status and assignee, sorting by priority or date, search and pages; creates, views, edits and deletes tasks and subtasks; assigns a task to a member. `npm install && npm run dev` starts the API and the web app together.

## Why
The assignment's base tracker (items 1–3) needs a usable UI, and the UI must be scaffolded by a coding agent (manual edits recorded in AGENT_LOG). The AI features (0004–0006) are added on top of this UI and its server layer.

## Scope
- Next.js (App Router) app in `apps/web` with Feature-Sliced Design, shadcn/ui and Tailwind; shared lint and TypeScript configs (web preset).
- Server layer of the web app (BFF): the browser talks only to the Next.js server; reads through route handlers and TanStack Query, writes through Server Actions; the API address and the server client never reach the browser.
- Contract client entry point for the web server; web never imports the server side of the contract.
- Task list: filter by status and assignee ("my tasks", "unassigned"), sort by priority or creation date, search, pages; filters live in the URL.
- Task CRUD: create, view, edit, delete; subtasks of a task (list, create, edit, delete); assignee on a task.
- Team members: "who am I" on first open (pick yourself or add yourself; a view preference on the client, not a security boundary), member list, add a member with the duplicate and similar-name rules of the API.
- UI states: loading, empty, error with retry, success; validation hints on the client, the API is the real check.
- Root `npm run dev` starts the API and the web app; web configuration validated at start.
- Carried over from 0002: the per-user rate limit behind the BFF, buffered JSON bodies from the BFF to the API, `Host` / `Origin` checks on the API.
- Unit tests of the web business logic (`model/`, `lib/`, stores).
- Module docs for `apps/web`.

## Out of scope
- AI features (0004–0006).
- Asking what to do with subtasks when a task is deleted, moving tasks or subtasks between tasks (engineer's ideas; need contract and API changes — a separate task).
- Component and network-level tests (RTL, MSW); browser checks run through QA.
- Authentication of any kind.
- CI (separate small task).

## Acceptance criteria
Rules already proven by the API in 0002 (limits, ordering, duplicate matching, cascade delete) are not repeated here; an AC below only says what the user sees of them. "The web app" is what the browser loads; "the web server" is the server side of the web app, the only caller of the API. "A hint" is a message next to the field that names the problem; when a hint is shown, nothing is sent.

### Backend

- **AC-BE-01** — The contract offers a client side for the web server
  Given the contract package,
  When the reviewer reads it and runs `npm run typecheck`,
  Then it offers a typed client side for calling the API, separate from the server side; the web app typechecks against it, and the API app is unchanged in behaviour.

- **AC-BE-02** — The rate limit counts the forwarded user address from the local machine
  Given the API running and a client on the local machine that sends a forwarded-address header,
  When it sends 100 requests within one minute forwarding address A, then a 101st forwarding A, then one forwarding address B,
  Then the 101st gets 429, an error with code `TOO_MANY_REQUESTS`, and the request forwarding B succeeds.

- **AC-BE-03** — A forwarded address from elsewhere is ignored
  Given the API listening on a non-local address and a client on another machine,
  When that client sends 101 requests within one minute, each forwarding a different made-up address,
  Then the 101st gets 429 `TOO_MANY_REQUESTS`: the requests are counted by the client's own address, not by the forwarded one.

- **AC-BE-04** — The web server never passes on a forwarded address
  Given the web app and the API running, and a browser that adds a forwarded-address header with a made-up address to every request,
  When the user works in the web app,
  Then the API never receives the made-up address from the web server; all users of the web app share the API's per-address limit of the web server's own address (Decision 2026-11-30, option (b)), and over the limit the user sees the too-many-requests message of AC-FE-41.

- **AC-BE-05** — The API serves only its own configured address and port
  Given the API running,
  When a client sends a request whose `Host` header is exactly the API's configured address and port, and separately requests whose `Host` names another host (for example `evil.example`), another name for the same machine, or the configured address with another port,
  Then the first is served; every other one is refused with status 403 and code `FORBIDDEN` in the shared error shape, with no task or member data in the body.

- **AC-BE-06** — Cross-site requests are refused
  Given the API running,
  When a client sends a read and, separately, a create — once with an `Origin` header of another site, once with `Sec-Fetch-Site: cross-site`, and once with neither header,
  Then the requests with either header are refused with status 403 and code `FORBIDDEN` in the shared error shape, nothing is stored and no data is returned; the requests with neither header are served as before.

- **AC-BE-07** — The web server sends complete JSON bodies
  Given the web app and the API running,
  When the user creates a member with a Ukrainian name, and creates and edits a task whose description has 5000 characters including Ukrainian letters and emoji,
  Then every write succeeds (no 411 or 415 from the API) and the stored text is exactly what the user typed.

- **AC-BE-08** — API and contract module docs are true
  Given the finished task,
  When the reviewer reads the API and contract module docs,
  Then they describe the client side of the contract, how the rate limit treats forwarded addresses, the `Host` allow-list and the cross-site check with their 403 `FORBIDDEN` refusal, the assignee and parent carried in a task (AC-BE-09 … AC-BE-13), and each statement matches the running behaviour.

- **AC-BE-09** — A task in the list carries its assignee
  Given tasks assigned to two different members and an unassigned task,
  When a client lists the tasks,
  Then each assigned task carries its assignee's id and name, and the unassigned task carries no assignee.

- **AC-BE-10** — A task in the list carries its parent
  Given a top-level task with a subtask assigned to a member,
  When a client lists the subtasks of that task, then the tasks of that member, then the tasks without filters,
  Then in the first two lists the subtask carries its parent's id and title; in the list without filters every task is top-level and carries no parent.

- **AC-BE-11** — A single task carries its assignee and parent
  Given an assigned subtask and an unassigned top-level task,
  When a client reads each of them on its own,
  Then the subtask carries its assignee's id and name and its parent's id and title; the top-level task carries no assignee and no parent.

- **AC-BE-12** — The assignee shown is the current one
  Given a task assigned to member A,
  When a client changes its assignee to member B, and then removes the assignee, reading the task and the list after each change,
  Then both show B's id and name after the first change and no assignee after the second.

- **AC-BE-13** — The parent title shown is the current one
  Given a subtask of a task titled "Old title",
  When a client changes the parent's title to "New title" and then reads the subtask and lists the parent's subtasks,
  Then both show the parent as "New title".

### Frontend

**Setup and tooling**
- **AC-FE-01** — One command starts the whole app
  Given a fresh clone, a filled `.env` and a supported Node version with pnpm 11,
  When the reviewer runs `npm install && npm run dev` in the repository root,
  Then both commands finish or start without errors, the API and the web app both start and log the address they listen on, the web address opens the app in a browser; stopping the command stops both.

- **AC-FE-02** — Web configuration is checked at start
  Given a `.env` where a variable the web app needs (for example the API address) is missing, and separately one where it has an invalid value,
  When the reviewer starts the web app,
  Then it exits with code 1 before serving pages, and the message names the variable and why it is wrong, without printing any value.

- **AC-FE-03** — Lint covers the web app
  Given an installed workspace,
  When the reviewer runs `npm run lint` in the repository root,
  Then it exits with code 0 and its output shows that the web app was checked with the same shared rules and formatting as the API and the contract; a deliberate rule or formatting violation in the web app makes it fail and name the file, the location and the rule.

- **AC-FE-04** — Lint enforces the layer boundaries of the web app
  Given, one at a time, a lower layer importing a higher one, a slice importing another slice of the same layer, and an import that reaches inside a slice instead of its public entry,
  When the reviewer runs `npm run lint`,
  Then each fails and names the file and the broken boundary.

- **AC-FE-05** — The web app cannot use the server side of the contract
  Given an import of the server side of the contract anywhere in the web app,
  When the reviewer runs `npm run lint`,
  Then it fails and names the file and the forbidden import; an import of the client side passes.

- **AC-FE-06** — Server-only code cannot reach the browser
  Given browser code that imports the code which calls the API,
  When the reviewer builds the web app,
  Then the build fails and names the import.

- **AC-FE-07** — Typecheck and unit tests of the web logic pass
  Given an installed workspace,
  When the reviewer runs `npm run typecheck` and `npm run test` in the repository root,
  Then both exit with code 0, and the test output shows web tests for reading and writing the list options in the address (including invalid and default values), the stored "who am I" choice, and the client validation hints.

- **AC-FE-08** — typescript-eslint is updated
  Given 2026-12-01 or later (the release age policy),
  When the reviewer reads the packages that declare typescript-eslint and runs `pnpm audit`, `npm run lint` and `npm run typecheck`,
  Then every one of them pins version 8.73.0, the audit no longer reports GHSA-g3hv-75wg-m249, and lint and typecheck pass.

- **AC-FE-09** — Web module doc is true
  Given the finished task,
  When the reviewer reads the web app's module doc,
  Then it states its purpose, its layers, that the browser talks only to the web server, its required configuration and its invariants, and each statement matches the running behaviour.

**Web server**
- **AC-FE-10** — The browser never talks to the API
  Given the web app open in a browser,
  When the reviewer uses every screen and reads the browser's network log, the page source and the loaded scripts,
  Then every request goes to the web app's own address, and the API's address and port appear nowhere.

- **AC-FE-11** — Web server errors carry no internals
  Given the API stopped, and separately an API refusal (for example a not-found task),
  When a client calls the web server's read endpoints and the browser performs a write,
  Then the answer carries a short safe message and a stable code, and never a stack trace, file path, the API's address or the API's raw response.

**Who am I**
- **AC-FE-12** — First open asks who you are
  Given a browser that has never opened the app, once with members in the team and once with none,
  When the user opens the app,
  Then before the task list the app asks who the user is: with members it offers to pick one from the list or add yourself; with none it offers only to add yourself. The question cannot be skipped: there is no way to reach the task list, or any other screen, before the choice.

- **AC-FE-13** — The choice is remembered
  Given a user who picked or added themselves,
  When they reload the page, and later close and reopen the browser,
  Then the app shows them as the current member and does not ask again.

- **AC-FE-14** — The choice can be changed
  Given a user shown as member A,
  When they choose to change who they are and pick member B,
  Then the app shows them as B from then on, also after a reload.

- **AC-FE-15** — A remembered member that no longer exists is asked again
  Given a browser that remembers a member the API does not know (for example after the database was reset),
  When the user opens the app,
  Then it asks who the user is, as on first open, instead of showing an error.

**Team members**
- **AC-FE-16** — Member list
  Given more than 10 members,
  When the user opens the member list, searches for part of a name and moves between pages,
  Then the names appear in the API's alphabet order, the search narrows them, and the pages work as in AC-FE-25.

- **AC-FE-17** — Member name hints
  Given the add-member form (on first open and in the member list),
  When the user submits an empty name, a name of only spaces, or a name longer than 40 characters,
  Then a hint names the problem and no member is created; a name of exactly 40 characters is accepted.

- **AC-FE-18** — An exact duplicate offers the existing member
  Given a member "Anna",
  When the user adds "anna",
  Then no member is created; the app says the name is taken and offers "Anna" — on first open, picking it makes the user "Anna".

- **AC-FE-19** — A similar name offers suggestions
  Given a member "Anna",
  When the user adds "Ana",
  Then no member is created at first; the app lists "Anna" as a similar member and lets the user pick it or confirm creating "Ana" anyway; confirming creates "Ana" and it appears in the member list.

**Task list**
- **AC-FE-20** — List shows the task essentials
  Given top-level tasks, some with subtasks and assignees,
  When the user opens the task list,
  Then each row shows the title, the status and the priority in words (not by colour alone), the assignee's name or "unassigned", the creation date and the number of subtasks; subtasks are not listed as rows of their own.

- **AC-FE-21** — Sort by priority or creation date
  Given tasks of different priorities created at different times,
  When the user opens the list, then sorts by priority and by creation date, each in both orders,
  Then the list opens newest first, and each sort shows the order the user chose.

- **AC-FE-22** — Filter by status
  Given tasks in all three statuses,
  When the user chooses one status, and then all statuses,
  Then the list shows only tasks with that status, and then all of them.

- **AC-FE-23** — Filter by assignee
  Given tasks and subtasks assigned to the current user, to another member, and unassigned,
  When the user chooses "my tasks", then "unassigned", then another member, then everyone,
  Then each shows only the matching tasks; a matching subtask appears as a row that names its parent task and leads to it; "everyone" shows top-level tasks again.

- **AC-FE-24** — Search
  Given tasks whose title or description contains "login",
  When the user searches for "LOGIN", combined with a status filter, and separately types more than 255 characters,
  Then the list shows only the matching tasks within that status; the long search shows a hint and is not sent.

- **AC-FE-25** — Pages
  Given 25 tasks,
  When the user opens the list and moves through the pages,
  Then each page shows 10 tasks, the current page and the number of pages are shown, and "previous" is unavailable on the first page and "next" on the last.

- **AC-FE-26** — Changing the list options starts at page 1
  Given the user on page 3,
  When they change the status, assignee, sort or search,
  Then the list shows page 1 of the new result.

- **AC-FE-27** — List options live in the address
  Given the user chose a status, an assignee, a sort, a search and page 2,
  When they reload the page, press back and forward, and open the copied address in another browser,
  Then each time the same options and page are restored and shown in the controls; with the default options the address holds no list options.
  "My tasks" is kept in the address as "mine", not as a member: when another person, who is a different member, opens an address with "my tasks", they see their own tasks; an address with a chosen other member opens with that same member for anyone.

- **AC-FE-28** — Invalid list options in the address
  Given an address with an unknown status, a non-number page or an unknown sort,
  When the user opens it,
  Then the list opens with the default value for each invalid option, silently: no error and no message.

- **AC-FE-29** — Empty list
  Given no tasks at all, and separately filters that match nothing,
  When the user opens the list,
  Then the first says there are no tasks yet and offers to create one; the second says nothing matches and offers to clear the filters.

- **AC-FE-46** — One page of the list costs one API request for the tasks
  Given 10 tasks on a page, assigned to different members, some of them subtasks shown under the assignee filter,
  When the user opens that page of the task list, with no filter and then with a member chosen,
  Then the API's request log shows one request for the tasks per page shown, and no extra request per task, per assignee or per parent.

**Tasks**
- **AC-FE-30** — Create a task
  Given the task list,
  When the user creates a task with a title, a description, a status, a priority and an assignee — and separately one with only a title,
  Then each appears in the list without a reload; the title-only task is `todo`, `medium` and unassigned — the form does not preselect the current user or anyone else as the assignee.

- **AC-FE-31** — Task field hints
  Given the create and edit forms,
  When the user submits an empty title, a title of only spaces, a title over 200 characters or a description over 5000,
  Then a hint names the field and nothing is saved; a 200-character title and a 5000-character description are accepted.

- **AC-FE-32** — View a task
  Given an existing task,
  When the user opens it from the list,
  Then they see its title, description (as written, line breaks kept), status, priority, assignee's name, creation and last-update date, and its subtasks; the page has its own address that opens the same task directly.

- **AC-FE-33** — A missing task shows "not found"
  Given the address of a deleted task, and separately an address with a malformed task id,
  When the user opens it,
  Then the app says the task was not found and offers a way back to the list.

- **AC-FE-34** — Edit a task
  Given an existing task with an assignee,
  When the user changes its title, status and priority and removes the assignee,
  Then the task view and the list show the new values without a reload, and the update date changes; there is no way to move the task under another task.

- **AC-FE-35** — Delete a task after confirmation
  Given a task with two subtasks,
  When the user chooses delete, first cancels, then confirms,
  Then cancelling keeps the task; the confirmation says the two subtasks will be deleted too; after confirming the task is gone from the list without a reload and its address shows "not found".

- **AC-FE-36** — A failed write keeps the user's input
  Given a task form with input, and the task deleted meanwhile (or the API stopped),
  When the user saves,
  Then the app shows what went wrong, keeps the typed input, and does not show the change as saved.

- **AC-FE-37** — Pick an assignee
  Given more than 10 members,
  When the user sets a task's assignee,
  Then they can choose "no assignee" or find any member by typing part of the name; the task shows the member's name, never an id.

**Subtasks**
- **AC-FE-38** — Subtasks of a task
  Given a top-level task,
  When the user adds two subtasks from its view,
  Then both appear in the task's subtask list with their status, priority and assignee, and the subtask count in the task list becomes 2.

- **AC-FE-39** — Work with a subtask
  Given a subtask,
  When the user opens, edits and deletes it,
  Then the view names its parent and leads back to it, offers no way to add a subtask under it, edits and deletes work as for a task (AC-FE-34, AC-FE-35), and the parent's subtask list and count update.

**Every screen**
- **AC-FE-40** — Loading state
  Given a slow API,
  When the user opens the task list, a task or the member list,
  Then a loading indicator is shown until the data arrives, without the empty-state message.

- **AC-FE-41** — Error with retry
  Given the API stopped, and separately the user over the rate limit,
  When the user opens the task list, a task or the member list,
  Then the screen says the data could not be loaded (or that there were too many requests, try again in a minute) and offers a retry; after the API is back, retry shows the data without a page reload.

- **AC-FE-42** — Text is shown as text
  Given a task titled `<img src=x onerror=alert(1)>` with a description `<script>alert(1)</script>`, and a member with such a name,
  When the user opens the list, the task and the member list,
  Then the text is shown literally and no script runs.

- **AC-FE-43** — Keyboard and labels
  Given any screen,
  When the user works with the keyboard only and with a screen reader,
  Then every action is reachable, focus is always visible, every field has a label, every icon-only button has a name, and dialogs keep focus inside and return it on close.

- **AC-FE-44** — Dark mode
  Given the system set to a dark colour scheme,
  When the user opens every screen,
  Then the app is dark and all text, controls, hints and states stay readable; with the system set to light the app is light. The app follows the system colour scheme only and offers no switch of its own.

- **AC-FE-45** — Data survives a reload and a restart
  Given tasks, subtasks and members created through the web app, one edited and one deleted,
  When the user reloads the page, and separately the reviewer restarts `npm run dev`,
  Then the app shows exactly the state before.

## Phases
Each phase is reviewed and committed on its own; each step is one implementer brief ending at a checkpoint the engineer can observe. Unit tests are written in the step whose behaviour they cover. Loading, error, text, keyboard and dark-mode rules (AC-FE-40 … AC-FE-44) apply to every screen from the phase that adds it; they are closed in Phase 4.

### Phase 0 — Contract and API changes (reviewed by both code reviewers)
Goal: the contract and the API are ready for a web server in front of them.
- Step 0.1 — Contract client side: the contract offers a typed client side for the web server, apart from the server side. Delivers: AC-BE-01.
- Step 0.2 — Rate limit per forwarded address: the API counts the forwarded address only from the local machine. Delivers: AC-BE-02, AC-BE-03.
- Step 0.3 — `Host` allow-list and cross-site check. Delivers: AC-BE-05, AC-BE-06.
- Step 0.4 — Assignee and parent in a task: a task in the list and a single task carry the current assignee's id and name and the current parent's id and title, or none. Delivers: AC-BE-09 … AC-BE-13.
- Step 0.5 — API and contract module docs. Delivers: AC-BE-08.
Checkpoint: typecheck; HTTP requests with forwarded addresses, a foreign `Host` and a cross-site origin; a list and a single task before and after changing an assignee and a parent's title.

### Phase 1 — Web app skeleton, tooling and the dev command
Goal: an empty web app that starts with the API, refuses bad configuration and is held to the shared rules.
- Step 1.1 — The app starts with one root command and checks its configuration. Delivers: AC-FE-01, AC-FE-02.
- Step 1.2 — Lint and build rules: shared rules, layer boundaries, the server side of the contract and server-only code kept out of the browser. Delivers: AC-FE-03, AC-FE-04, AC-FE-05, AC-FE-06.
Checkpoint: fresh `npm install && npm run dev`; a missing web variable; each lint and build violation.

### Phase 2 — Web server layer, "who am I" and team members
Goal: the browser reads and writes only through the web server; the user says who they are and manages the team.
- Step 2.1 — Web server reads and writes: never passes on a forwarded address, sends complete JSON bodies, hides the API and its errors. Delivers: AC-FE-10, AC-FE-11, AC-BE-04 (AC-BE-07 is checked here with a member and closed in Step 4.1 with tasks).
- Step 2.2 — "Who am I" on first open, remembered and changeable. Delivers: AC-FE-12 … AC-FE-15.
- Step 2.3 — Member list and adding members with the duplicate and similar-name answers. Delivers: AC-FE-16 … AC-FE-19.
Checkpoint: first open with and without members, reload, change; add "anna" and "Ana" next to "Anna"; browser network log; two addresses over the rate limit.

### Phase 3 — Task list
Goal: the list of the assignment — filters, sort, search, pages — kept in the address.
- Step 3.1 — List rows, sort, status and assignee filters, search, pages, one API request for the tasks per page. Delivers: AC-FE-20 … AC-FE-26, AC-FE-46.
- Step 3.2 — List options in the address and empty states. Delivers: AC-FE-27, AC-FE-28, AC-FE-29.
Checkpoint: 25 tasks; each filter, sort and search; reload, back, a shared address ("my tasks" and a chosen member) opened as another member, an invalid address; the API request log while paging.

### Phase 4 — Task create, view, edit, delete; subtasks; assignee
Goal: full task and subtask management in the browser.
- Step 4.1 — Create, view, edit, delete, failed writes, assignee picker. Delivers: AC-FE-30 … AC-FE-37, AC-BE-07.
- Step 4.2 — Subtasks. Delivers: AC-FE-38, AC-FE-39.
- Step 4.3 — Closing every screen: states, text, keyboard, dark mode, persistence, unit tests, web module doc. Delivers: AC-FE-40 … AC-FE-45, AC-FE-07, AC-FE-09.
Checkpoint: create, edit and delete a task with subtasks; a 5000-character description; the API stopped; keyboard-only pass; dark scheme; restart `npm run dev`; `npm run test`.

### Phase 5 — typescript-eslint update (from 2026-12-01)
Goal: the dev-tool advisory is closed. Delivers: AC-FE-08.
Checkpoint: `pnpm audit`, `npm run lint`, `npm run typecheck`.

## Decisions
- 2026-11-29 — Intake (engineer): Full flow (several sides, the contract gets a client entry point, new dependencies, a security surface).
- 2026-11-29 — Rate limit behind the BFF: option (a) — the web server forwards the user's address in `X-Forwarded-For`, and the API trusts that header only from the loopback address; the per-address limit stays in the API.
- 2026-11-29 — `Host` and `Origin` checks on the API (security notes SEC-S2) are done in this task: an allow-list for `Host` and a check of cross-site requests.
- 2026-11-29 — The engineer's ideas (ask what to do with subtasks when deleting a task; moving tasks and subtasks between tasks) are out of scope: they change the contract and the API and contradict AC-BE-68 of 0002; a separate task after 0003.
- 2026-11-29 — typescript-eslint is updated to 8.73.0 (minimatch GHSA-g3hv-75wg-m249) as a separate step of this task once the version passes `minimumReleaseAge` (from 2026-12-01).
- 2026-11-29 — Open questions of the AC (engineer): Q-9 option (a) — the API returns the assignee as `{ id, name }` and the parent as `{ id, title }` inside a task in the list and in a single task (a read-time join; only ids are stored), so one screen costs one API request; a contract and API change in Phase 0. Q-1 — the `Host` allow-list holds only the configured `API_HOST:API_PORT`; a refusal is 403 with a new transport code `FORBIDDEN`, shared with the cross-site check. Q-2 — cross-site means an `Origin` of another site or `Sec-Fetch-Site: cross-site`, for every method; a request with neither header (the web server, curl) is served. Q-3 — the web server ignores a forwarded-address header sent by the browser and forwards the address of the connection it received. Q-4 — "my tasks" is kept in the address as a relative `mine` (each viewer sees their own tasks); a chosen member is kept as their id. Q-5 — invalid list options in the address fall back to the defaults silently. Q-6 — the "who am I" question cannot be skipped. Q-7 — dark mode follows the system colour scheme only, no switch in the app. Q-8 — a new task has no assignee by default, as in the API.
- 2026-11-29 — AC and phases approved (engineer). FSD boundaries are linted with `eslint-plugin-boundaries` (supersedes the 0002 choice of `import/no-restricted-paths`: `eslint-plugin-import` does not support ESLint 10). Dependencies approved at the versions of the vetting cards (Next 16.4.6, React 19.3.1, TanStack Query 5.107.1, Zustand 5.1.0, Tailwind 4.3.5, shadcn utilities, `@orpc/client` and `@orpc/openapi-client` 1.16.2, Vitest 5.1.0 for web, Next and React Hooks lint plugins); the engineer installs them. shadcn components are generated with the CLI run by the engineer; versions stay exact. Root `npm run dev` runs both apps through pnpm, no extra package.
- 2026-11-30 — Step 0.4 (engineer): task responses carry `assignee: { id, name } | null` and `parent: { id, title } | null` in place of `assigneeId` / `parentId` (no consumer yet; inputs and filters keep the ids). `API_HOST` of an unspecified address (`0.0.0.0`, `::`) is refused at start. A broken assignee or parent link in a read fails loudly (500) instead of an empty name.
- 2026-11-30 — Phase 0 review triage (engineer): fixed in Phase 0 — F2, F5 (doc accuracy), F3 (403 / 429 reach the client as contract errors), F6 (test files and `TestApp` composition), F8 (no cast over a missing re-read), F9 (remaining 404 / 400 literals), FE-F1 (`./client` re-exports the safe-call helper so error data is typed), FE-F2 + FE-F4 (request types and `TaskAssignee` / `TaskParent` exported from the contract). F4 — option (a): `API_HOST` is refused when the parsed address is unspecified (any spelling). S3 — option (a): the docs state that the web server must reach the API over loopback (otherwise all users share one rate-limit bucket). FE-F5 — the forwarded address is set by a web-server helper (Step 2.1), not required by the contract client. Added to later steps: Step 1.2 — lint allows `@packages/contract/client` only in the web server's API layer (and in API tests); Step 2.1 — the web server overwrites `X-Forwarded-For`, never appends. `contracts.md` records the test-only use of `./client` in the API. FE-F6 and S4: nothing to do.
- 2026-11-30 — Phase 1 (engineer): `next-env.d.ts` is generated and git-ignored; `@/` alias imports are allowed only in `src/shared/ui` (generated shadcn code), our code imports by relative paths so the layer rules see every import (no TypeScript resolver dependency); the web `dev` script checks the configuration before Next starts; Phase 1 review by the frontend code reviewer only (no user input, routes or rendering in this phase).
- 2026-11-30 — Phase 1 review (engineer): F1–F5 fixed (boundary messages per cause; outside a `shared` segment only its `index.ts` may be imported, so server-only entries cannot be bypassed; port message; validator and loader tests; `color-scheme` in dark mode). The config check before `next dev` runs with `tsx` (devDependency of web, the version the API uses) instead of a Vite server.
- 2026-11-30 — shadcn components (engineer ran the CLI 4.23.0: button, input, label, textarea, dialog, select, badge, card, skeleton, alert, separator, table, pagination, popover, dropdown-menu). The CLI added the npm package `cn` with a range; option (a): the package is removed (engineer) and the generated components import our `cn` helper (`clsx` + `tailwind-merge`); a lint rule forbids importing `cn` from npm so a later generation cannot slip it back in.
- 2026-11-30 — Step 2.1, real user address (engineer): option (b). Next 16 keeps a browser-sent `X-Forwarded-For` (it fills the header only when absent), so a trusted per-user address needs a custom Node server around Next; the engineer rejected the custom server. The web server sends no forwarded address and drops any the browser sent; all users of the web app share one API rate-limit bucket (the web server's loopback address). AC-BE-04 rewritten. The API keeps its loopback-only trust rule (AC-BE-02, AC-BE-03).
- 2026-11-30 — Phase 2 review (engineer): SEC-F1 — the web server refuses with 403 any request whose `Host` is not its own `127.0.0.1:<port>` (DNS rebinding would otherwise reach the API through the web server); code F2 option (a) — the current member is loaded on the server from the cookie and handed to the client cache (first render is server-rendered, no member→tasks waterfall); F3 + F6 + SEC-F2 — `shared` maps only generic error codes, member refusals are parsed by the member feature with the contract schema and only the parsed member / suggestions reach the browser; F1 (text spacing), F5 (unused exports), F7 (focus, dialog, `use client`) fixed. F4 accepted as documented.
- 2026-11-30 — Phase 3 review (engineer): F2 option (a) — dates are shown in the browser's time zone (the server renders UTC, the client replaces it after hydration); F1 + F6 (previous list kept while loading, a pending indicator, the pager and its live region stay mounted), F3 (chosen assignee marked by `aria-pressed` and an icon, not colour alone), F4 (one cache-key builder for server and client with a test; route tests for `mine`), F7, F8 (search trimmed when read from the address) fixed. F5 (a skeleton stuck once after a dev restart) is re-checked in QA. For Phase 4: writes invalidate the task lists; the task title links to its page.
- 2026-11-30 — Phase 4 review (engineer): F1 (the delete dialog cannot close while deleting; navigation after delete lives in the hook), F2 (the layout's member lookup no longer blocks the first response: a loading state on hard loads too), F3 (no refetch of the deleted task's subtasks), F4 (more than 100 subtasks: "showing the first 100 of N", no subtask paging), F5 (the form draft keeps only the assignee id), F6 (a test that a failed write leaves the cache untouched), SEC-F1 (task data from the API is parsed with the contract schema before it reaches the browser: edit action, task route, prefetch), and a create whose reply cannot be parsed shows a general error, not "nothing was saved" (no duplicate on retry).
- 2026-11-30 — QA run 1 (engineer): S21 is a stale doc line, not a defect (`next start -p` without `PORT` serves its own port: Next sets `PORT` from `-p`); the doc is corrected. S68 (dark mode) verified by the engineer. F5 (an assignee changed between runner steps) was the engineer's own edit, not a defect. Fixed in one round: F6 — the web server's API calls time out (~10 s) and end in the "unavailable" error with retry; F7 — a task created outside the active filters shows a short notice with a link to it; F4 — "Last updated" shows the date and the time; FA2 — the `API_URL` start error names the part that is wrong; F1 — a favicon. F2 (no "pick" button for a similar name on `/members`) and F3 (extra `/members` requests on hard loads and the assignee filter) are accepted as they are.
- 2026-11-30 — Phase 5 (engineer): goes into the same PR as Phases 0–4; the PR is opened after it. typescript-eslint 8.73.0 was installed about three hours before it passed `minimumReleaseAge` (2026-11-30 17:07 UTC), through a `minimumReleaseAgeExclude` list of the eleven `@typescript-eslint/*@8.73.0` packages in `pnpm-workspace.yaml`; `pnpm dedupe` moved `eslint-plugin-perfectionist` to the same version. The list is temporary and is removed in a separate commit after the merge.
- 2026-11-30 — Demo seed (engineer): a separate command `npm run db:seed` fills only an empty database (no members and no tasks) and does nothing otherwise; `npm run dev` stays unchanged, so the empty states remain reachable. Size: about 6 members (Ukrainian and Latin names), about 25 top-level tasks over every status and priority (three list pages), a few subtasks, some tasks unassigned. Written through the services, so every rule of the API applies.

## Open questions
None — Q-1 … Q-9 are answered in Decisions (2026-11-29).

## Result
- Delivered: AC-BE-01 … AC-BE-13, AC-FE-01 … AC-FE-46 in PR #4 (merged 2026-11-30); typescript-eslint 8.73.0 (Phase 5) and the demo seed (`npm run db:seed`) in the same PR.
- QA: run 1, 63 steps — NO-GO only on S21 (a stale line in the web module doc, not a defect); fixed together with the findings: API call timeout, a notice for a task hidden by the filters, time in "Last updated", precise `API_URL` errors, favicon. Dark mode checked by the engineer.
- Found later (in 0004): writes failed with 411 under `next start`; fixed in 0004 (the contract client sends buffered bodies).
- Not verified yet: S78 / AC-FE-01 (fresh clone, `npm install && npm run dev`) — the engineer runs it after PR #5.
- Known limitations: one shared API rate-limit bucket for all web users; the app answers only at `127.0.0.1:<port>`; a timed-out API call is not aborted.
- Carried over: moving tasks between parents and the choice on deleting a parent — after the assignment's features.
