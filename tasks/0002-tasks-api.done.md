# Tasks API: persistent CRUD with filtering, sorting and pagination
Flow: Full

## Goal
The API stores tasks between restarts and offers full CRUD with filtering by status, sorting by priority or date, and pagination. Subtasks are tasks with a parent (one level deep); deleting a parent deletes its subtasks. `npm run dev` starts the API. The workspace gets a shared code style (lint + formatting) that every package follows.

## Why
The base tracker from the assignment (items 1–3: CRUD, list with filter and sort, persistence). The UI (0003) and the AI agents (0004–0006) are built on this API. Lint is set up now, with the first real code, so the style is enforced from the start.

## Scope
- Shared code style for the workspace: shared TypeScript configs and a shared lint + formatting config as workspace packages, used by api and contract (web joins in 0003).
- API contract for tasks: list (filter by status and parent, sort by priority or creation date, order, page-based pagination with page meta and optional search), get, create, update, delete.
- API server replacing the 0001 stub; listens on the local interface only.
- Configuration validated at startup: every required variable, including the OpenAI key; the database path resolves against the repo root.
- Persistence in SQLite with migrations applied at startup.
- Security of the HTTP surface: security headers, request body limit, rate limiting, safe error responses.
- Structured logging.
- `npm run dev` for the API; `npm run lint`, `npm run test`.
- Unit tests of the tasks service.
- Team members: list and create; a task may have an assignee (optional); the task list can be filtered by assignee.
- Module doc for the API.

## Out of scope
- Web app (0003), AI features (0004+).
- API/contract tests over HTTP and repository tests on an in-memory DB (deferred by the plan; HTTP behaviour is checked by QA in this task).
- Cursor pagination.
- Authentication of any kind (sessions, codes, passwords, fingerprinting).
- The member picker and "my tasks" in the UI (0003).
- CI (separate small task after lint and tests exist).

## Acceptance criteria
Values come from the answered Open questions (Q-n given for traceability) and the Decisions. "Error with code X" means the response body carries the stable, machine-readable code X. "The validation code" is `BAD_REQUEST` (status 400). Letter case is ignored for Ukrainian letters as well as Latin ones wherever an AC says "ignoring letter case". The three apostrophe forms `'`, `’` and `ʼ` count as one character in member names and in search.

### Backend

**Shared code style**
- **AC-BE-01** — Lint passes on the delivered code
  Given an installed workspace,
  When the reviewer runs `npm run lint` in the repository root,
  Then it exits with code 0 and its output shows that the api app and the contract package were both checked, for lint rules and formatting alike.

- **AC-BE-02** — Lint reports a rule violation
  Given a deliberate lint violation in the api app (for example a console call or an unused variable not starting with `_`) and, separately, one in the contract package,
  When the reviewer runs `npm run lint`,
  Then it exits with a non-zero code and names the package, the location and the broken rule.

- **AC-BE-03** — Formatting violations are reported by lint
  Given a file in the api app or the contract package that breaks the shared formatting (for example single quotes or a line longer than 120 characters),
  When the reviewer runs `npm run lint` in the repository root,
  Then it exits with a non-zero code and names the file, the location and the broken formatting rule. There is no separate formatting command; the passing run on the delivered code is AC-BE-01.

- **AC-BE-04** — Install and typecheck still work with the shared configs
  Given a fresh clone on a supported Node version with pnpm 11,
  When the reviewer runs `npm install` twice and then `npm run typecheck`,
  Then both installs exit with code 0 and leave the lockfile unchanged, and typecheck passes for the web app, the api app and the contract package.

**Contract**
- **AC-BE-05** — The contract describes the tasks API
  Given the contract package,
  When the reviewer reads it and runs `npm run typecheck`,
  Then it defines a task (id, title, description, status `todo` / `in-progress` / `done`, priority `low` / `medium` / `high`, parent, number of subtasks, created and updated date-times as ISO strings) and five operations — list, get, create, update, delete — with their inputs, outputs and the error codes each can return; the list uses the shared page options (page, perPage, sort key, sort order, optional search) and the shared page response (the items plus page meta: page, perPage, itemCount, pageCount, hasPreviousPage, hasNextPage); both apps typecheck against it.

**Configuration, server, persistence**
- **AC-BE-06** — `npm run dev` starts the API
  Given a filled `.env` and an installed workspace,
  When the reviewer runs `npm run dev` in the repository root,
  Then the API starts without errors, logs the host and port it listens on, and answers HTTP requests on that address.

- **AC-BE-07** — Missing required variable stops startup
  Given a `.env` where one required variable (for example `OPENAI_API_KEY` or `DATABASE_PATH`) is removed,
  When the reviewer starts the API,
  Then it exits with a non-zero code before listening, and the message names the missing variable and prints no secret value.

- **AC-BE-08** — Invalid variable stops startup
  Given a `.env` where a variable has an invalid value (for example `API_PORT=abc`),
  When the reviewer starts the API,
  Then it exits with a non-zero code before listening, and the message names the variable and why it is invalid.

- **AC-BE-09** — Reachable on the local interface only
  Given the API running with the values from `.env.example` (`API_HOST=127.0.0.1`),
  When a client connects through `127.0.0.1` and, separately, through the machine's network address,
  Then the first gets an HTTP response and the second is refused. (Local-only is the default value; a different `API_HOST` set by whoever owns the environment is not refused at startup, Q-8.)

- **AC-BE-10** — First start creates the database
  Given no database file at the configured path,
  When the reviewer starts the API — once from the repository root and once from inside the api app folder —
  Then both times it starts without errors and uses one database file at `DATABASE_PATH` resolved against the repository root, not against the folder the command ran from.

- **AC-BE-11** — Restart on an existing database is safe
  Given a database created by an earlier start,
  When the reviewer starts the API again,
  Then it starts without errors, does not recreate or empty the database, and pending schema changes (if any) are applied.

- **AC-BE-12** — Structured request logs
  Given the API running,
  When the reviewer sends any request,
  Then the API writes one structured log entry for it with at least method, path, response status and duration, and no log entry contains the OpenAI key or a request body.

**Tasks: create, read, update, delete**
- **AC-BE-13** — Create a task
  Given a valid title with spaces at both ends, and optionally a description (which may be empty), status and priority,
  When the client creates a task,
  Then the response is a success with the new task: a server-made id, the title without the surrounding spaces, the given values, no parent, no subtasks, and created and updated date-times set by the server; when status or priority are not given they are `todo` and `medium` (Q-2, Q-3).

- **AC-BE-14** — Server-owned fields cannot be set by the client
  Given a create or update request that also sends an id, created date or updated date — including an update of task A whose body carries the id of another existing task B,
  When the client sends it,
  Then the request succeeds and the stored task keeps the server's own id and dates, not the sent ones; the task changed is always the one named in the address (A), and task B is unchanged.

- **AC-BE-15** — Unknown fields are ignored
  Given a create or update request with a field the task does not have (for example `color`),
  When the client sends it,
  Then the request succeeds, the field is not stored and does not appear in any later response.

- **AC-BE-16** — Missing or empty title is rejected
  Given a create request without a title, with an empty title or with a title of only spaces — and an update that sets the title to empty or only spaces,
  When the client sends it,
  Then the response is 400, an error with the validation code that names the title field, and nothing is created or changed (Q-2).

- **AC-BE-17** — Too long title or description is rejected
  Given a title of 201 characters after trimming, or a description of 5001 characters,
  When the client creates or updates a task with it,
  Then the response is 400, an error with the validation code that names the field, and nothing is stored or changed; a title of exactly 200 characters and a description of exactly 5000 are accepted (Q-1).

- **AC-BE-18** — Invalid status or priority is rejected
  Given a status outside `todo` / `in-progress` / `done` or a priority outside `low` / `medium` / `high` (including a different letter case),
  When the client creates or updates a task with it,
  Then the response is 400, an error with the validation code that names the field, and nothing is stored or changed.

- **AC-BE-19** — Get a task by id
  Given an existing task,
  When the client requests it by id,
  Then the response is a success with the same values that were stored.

- **AC-BE-20** — Unknown id is not found
  Given a well-formed id that no task has,
  When the client gets, updates or deletes a task with it,
  Then the response is 404, an error with code `NOT_FOUND`, and nothing changes.

- **AC-BE-21** — Malformed id is rejected
  Given an id that is not a valid task id (for example `abc`),
  When the client gets, updates or deletes a task with it,
  Then the response is 400, an error with the validation code, and nothing changes.

- **AC-BE-22** — Update a task
  Given an existing task,
  When the client updates some of its fields (partial update, Q-4),
  Then the response shows the new values, the fields not sent are unchanged, the created date is unchanged and the updated date is later than before; a following get returns the same values.

- **AC-BE-23** — Delete a task
  Given an existing task without subtasks,
  When the client deletes it,
  Then the response is 204 with an empty body, a following get returns 404 `NOT_FOUND`, the task no longer appears in the list, and deleting it again returns 404 `NOT_FOUND`.

**Subtasks**
- **AC-BE-24** — Create a subtask
  Given an existing top-level task,
  When the client creates a task with that task as its parent,
  Then the response is a success, the new task shows that parent, and it appears when the list is filtered by that parent.

- **AC-BE-25** — Parent must exist
  Given a well-formed parent id that no task has,
  When the client creates a task with it as the parent,
  Then the response is 404, an error with code `NOT_FOUND` that says the parent was not found, and no task is created (Q-6).

- **AC-BE-26** — Only one level of subtasks
  Given an existing subtask,
  When the client creates a task with that subtask as its parent,
  Then the response is 409, an error with code `SUBTASK_DEPTH` that says a subtask cannot have subtasks, and no task is created.

- **AC-BE-27** — Deleting a parent deletes its subtasks
  Given a task with two subtasks and an unrelated task,
  When the client deletes the parent,
  Then the response is 204 with an empty body; the parent and both subtasks return 404 `NOT_FOUND` on get, the top-level list's itemCount drops by one, the list filtered by the old parent is empty, and the unrelated task is untouched.

**List: filter, sort, paginate**
- **AC-BE-28** — Empty list
  Given no tasks,
  When the client requests the list,
  Then the response is a success with no items, itemCount 0, pageCount 0, and hasPreviousPage and hasNextPage both false.

- **AC-BE-29** — Filter by status
  Given top-level tasks in each of the three statuses,
  When the client requests the list filtered by one status,
  Then only top-level tasks with that status are returned and itemCount counts only them.

- **AC-BE-30** — Filter by parent
  Given two parents with subtasks each, in different statuses,
  When the client requests the list filtered by one parent, then by that parent and one status, then by a well-formed parent id no task has,
  Then the first returns only that parent's subtasks; the second only those of its subtasks with that status; the third is a success with no items and itemCount 0, not an error (Q-5, Q-6).

- **AC-BE-31** — Sort by priority, both orders
  Given tasks with low, medium and high priority, including two of equal priority created one after another,
  When the client requests the list sorted by priority descending, and then ascending,
  Then descending returns high, then medium, then low, and ascending the reverse — by importance, not alphabetically; tasks of equal priority are ordered newest first in both (Q-7).

- **AC-BE-32** — Sort by creation date, both orders, and the default
  Given tasks created one after another,
  When the client requests the list sorted by creation date descending, then ascending, then with no sort key or order,
  Then descending returns the newest first, ascending the oldest first, and the request without sort is the same as descending by creation date (Q-7).

- **AC-BE-33** — Pagination with page meta
  Given more tasks than one page holds (for example 5 tasks and perPage 2),
  When the client requests page 1, 2, 3 and 4,
  Then each page holds at most perPage items in the requested order, consecutive pages neither repeat nor skip tasks, every response's meta shows the requested page and perPage, itemCount = all matching tasks and pageCount = itemCount divided by perPage rounded up; hasPreviousPage is false only on page 1, hasNextPage is false only on the last page; a page past the last returns no items with the same itemCount and pageCount.

- **AC-BE-34** — Filter, sort and pagination combine
  Given tasks in several statuses and priorities,
  When the client requests one status, sorted by priority, with page and perPage,
  Then the page holds only that status, in priority order, and itemCount counts all tasks with that status.

- **AC-BE-35** — Invalid list parameters are rejected
  Given a list request with an unknown status, an unknown sort key or sort order, a page or perPage of zero or less, or a non-number page or perPage,
  When the client sends it,
  Then the response is 400, an error with the validation code that names the parameter.

- **AC-BE-36** — Default and maximum page size
  Given 12 tasks and three list requests: perPage 101, perPage 100, and one without page or perPage,
  When the client sends them,
  Then perPage 101 gets 400, an error with the validation code that names perPage; perPage 100 succeeds; the request without page or perPage returns page 1 with perPage 10 and 10 items (Q-9).

**Persistence and tests**
- **AC-BE-37** — Data survives an API restart
  Given tasks and subtasks created, one updated and one deleted,
  When the reviewer stops the API and starts it again with `npm run dev`,
  Then the list and get return exactly the state before the restart, including dates and parent links, and the deleted task stays gone.

- **AC-BE-38** — Tests of the tasks behaviour pass
  Given an installed workspace,
  When the reviewer runs `npm run test` in the repository root,
  Then it exits with code 0, and the output shows tests for creating, updating, deleting (including subtasks), the one-level rule, filtering, sorting and pagination — both for the tasks rules and for the stored-data behaviour checked against a real database (filters, search, order, subtask counts, deleting a parent with its subtasks).

**HTTP security and errors**
- **AC-BE-39** — Security headers
  Given the API running,
  When the client sends a successful request and, separately, requests that fail with 400, 404, 413, 429 and 500,
  Then every one of these responses carries `X-Content-Type-Options: nosniff` and a header that denies framing, and none carries `X-Powered-By` or another header naming the server framework.

- **AC-BE-40** — Body size limit
  Given a create and an update request with a body larger than 100 KB (Q-11), and a create request with valid fields and a body just under 100 KB,
  When the client sends them,
  Then both large requests get 413, an error with code `PAYLOAD_TOO_LARGE`, and nothing is stored or changed; the request just under the limit is accepted.
  And when a create or an update is sent with its body streamed, without a declared length (of any size, including over the limit), the response is 411, an error with code `LENGTH_REQUIRED`, nothing is stored or changed, and the API keeps answering other requests afterwards.

- **AC-BE-41** — Malformed JSON body
  Given a create or update request whose body is not valid JSON,
  When the client sends it,
  Then the response is 400, an error with code `BAD_REQUEST` with no list of field issues, and the body shows no parser message or stack trace.

- **AC-BE-42** — Rate limiting
  Given one client address that has sent 100 requests within one minute, to any routes,
  When it sends the 101st within that minute,
  Then the response is 429, an error with code `TOO_MANY_REQUESTS`; requests succeed again once the minute has passed (Q-12).

- **AC-BE-43** — Errors carry a stable code and no internals
  Given any failing request — validation, not found, conflict, too large, body without a declared length (`LENGTH_REQUIRED`), body that is not JSON (`UNSUPPORTED_MEDIA_TYPE`), malformed body, rate limited, unknown route, or an unexpected server failure,
  When the client reads the response,
  Then the body has the same error shape with a stable code and a human-readable message, and never contains a stack trace, file path, SQL, database message or configuration value; an unexpected failure returns 500, an error with code `INTERNAL_SERVER_ERROR` (its log entry is AC-BE-86, the unknown route is AC-BE-87).

- **AC-BE-44** — API module doc is true
  Given the finished task,
  When the reviewer reads the API module doc,
  Then it states the module's purpose, its public routes, its dependencies and its invariants (local interface only, required configuration, migrations at startup, one level of subtasks, cascade delete), and how the cost of search and of the member name check grows with the number of tasks and members (search reads every row it searches; every member whose name is within two characters of the new name's length is compared, with no cap) and when that should be revisited; each statement matches the running behaviour.

**Team members and assignees**
- **AC-BE-45** — The contract describes members and assignees
  Given the contract package,
  When the reviewer reads it and runs `npm run typecheck`,
  Then it defines a team member (id, name, created date-time as an ISO string), the operations to list members, get one member by id and create a member, an optional assignee on a task (in create, update and responses), an assignee filter on the task list (a member or "unassigned"), the explicit confirmation a client sends to create a member despite a close match, and the error codes these return; the member list uses the same shared page options and page response as the task list; both apps typecheck against it.

- **AC-BE-46** — List team members, by name in alphabet order, with pages
  Given no members; later members "Olga", "anna" and "Boris"; and, in a separate run, members "Ярослав", "Anna", "Аннета", "Борис", "Анна-Марія", "Анна", "Ґанна", "Гліб", "Євген", "Дмитро" and "7even" (created with the confirmation of AC-BE-61 where a close match is answered),
  When the client requests the member list each time, and then requests the first set with perPage 2, pages 1 and 2,
  Then the first response has no items and itemCount 0; the second lists "anna", "Boris", "Olga" (ignoring letter case) with their ids and names; the third lists Анна, Анна-Марія, Аннета, Борис, Гліб, Ґанна, Дмитро, Євген, Ярослав, Anna, 7even — Ukrainian alphabet first (Ґ after Г, Є after Е), then Latin, a space, hyphen or apostrophe before any letter, and a name starting with any other character (such as a digit) after all letters; the paged requests return two and then one member with page meta as in AC-BE-33; default page size 10 and maximum 100 apply as in AC-BE-36 (Q-9, Q-19).

- **AC-BE-47** — Create a team member
  Given a valid name with spaces at both ends (for example "  Anna  "),
  When the client creates a member, also sending a field a member does not have and an id or created date of its own,
  Then the response is a success with a server-made id, the name without the surrounding spaces ("Anna") and a created date set by the server; the extra field is not stored and the sent id and date are ignored.

- **AC-BE-48** — Missing or empty member name is rejected
  Given a create-member request without a name, with an empty name, or with a name of only spaces,
  When the client sends it,
  Then the response is 400, an error with the validation code that names the name field, and no member is created.

- **AC-BE-49** — Too long member name is rejected
  Given a name of 41 characters after trimming, and separately a name of exactly 40 characters surrounded by spaces,
  When the client creates a member with each,
  Then the first gets 400, an error with the validation code that names the name field, and no member is created; the second is created with the 40-character name.

- **AC-BE-50** — Create and update a task with an assignee
  Given two existing members,
  When the client creates a task assigned to the first member, then updates it to the second,
  Then each response and a following get show the assignee that was sent, and other fields are unchanged by the update; a task created without an assignee, and a task created with the assignee explicitly set to none, both succeed and show no assignee.

- **AC-BE-51** — Assignee must be an existing member
  Given a well-formed member id that no member has,
  When the client creates or updates a task with it as the assignee,
  Then the response is 404, an error with code `NOT_FOUND` that says the member was not found, and nothing is stored or changed.

- **AC-BE-52** — Malformed assignee id is rejected
  Given an assignee value that is not a valid member id (for example `abc`),
  When the client creates or updates a task with it, or filters the list by it,
  Then the response is 400, an error with the validation code that names the assignee field.

- **AC-BE-53** — Remove an assignee
  Given a task with an assignee,
  When the client updates the task to have no assignee,
  Then the response and a following get show no assignee, the member still exists, and the task's other fields are unchanged.

- **AC-BE-54** — Filter the task list by assignee
  Given tasks assigned to member A, tasks assigned to member B and unassigned tasks,
  When the client requests the list filtered by member A,
  Then only member A's tasks are returned and itemCount counts only them.

- **AC-BE-55** — Assignee filter combines with the other list options
  Given member A's tasks in several statuses and priorities,
  When the client requests member A's tasks with one status, sorted by priority, with page and perPage,
  Then the page holds only member A's tasks with that status, in priority order, and itemCount counts all of them.

- **AC-BE-56** — Members and assignments survive an API restart
  Given members created and tasks assigned to them, one assignee removed,
  When the reviewer stops the API and starts it again with `npm run dev`,
  Then the member list, each task's assignee and the assignee filter return exactly the state before the restart.

- **AC-BE-57** — No authentication and no current user
  Given the API running,
  When a client with no credentials, cookies or identifying headers lists and creates members and creates, updates and filters tasks,
  Then every request succeeds; the same request gives the same result whoever sends it; the API offers no login and no "who am I" or "my tasks" answer of its own — "my tasks" is only the assignee filter with a member id the client chose.

- **AC-BE-58** — Tests cover members and assignees
  Given an installed workspace,
  When the reviewer runs `npm run test`,
  Then it exits with code 0, and the output shows tests for creating members, name validation, exact and close duplicate names (including Ukrainian letters and the three apostrophe forms), the existing-member rule for assignees, removing an assignee, the assignee and "unassigned" filters, and the page meta — both for the rules and for the stored-data behaviour checked against a real database (member order, search, the duplicate rule, the assignee filters).

- **AC-BE-59** — Exact duplicate member name is refused
  Given a member "Anna" and a member "Олена",
  When the client creates a member named "anna" or " ANNA ", and separately "олена" or "ОЛЕНА" — with or without the confirmation of AC-BE-61,
  Then no member is created, the response is 409, an error with code `MEMBER_NAME_TAKEN`, and it carries the existing member (its id, name and created date) so the client can pick it.

- **AC-BE-60** — Close match offers the existing member
  Given a member "Anna" and a member "Boris",
  When the client creates, without confirmation, a member whose name differs from "Anna" by one or two letter edits, ignoring letter case and surrounding spaces (for example "Ana" or " anya "), and separately one that differs by three or more (for example "Andrew"),
  Then for the close names no member is created, the response is 409, an error with code `SIMILAR_MEMBERS`, listing "Anna" as a similar existing member (with id, name and created date) and not "Boris"; the distant name is created at once with no suggestions (Q-21). When seven existing members are close to the new name — some one edit away, some two — the response lists exactly 5 of them: every one-edit name before any two-edit name, and names at the same distance in the alphabet order of AC-BE-46.

- **AC-BE-61** — Confirmed close match is created
  Given a member "Anna" and a close name "Ana" that was answered with suggestions,
  When the client sends the same create request again with the explicit confirmation,
  Then the member "Ana" is created and appears in the member list next to "Anna".

- **AC-BE-62** — Filter for unassigned tasks
  Given tasks assigned to members and tasks with no assignee,
  When the client requests the list filtered by "unassigned", alone and combined with a status,
  Then only tasks with no assignee (and that status) are returned, of any level — an unassigned subtask of an assigned parent is returned, showing its parent — and itemCount counts only them (Q-18, Q-24).

- **AC-BE-63** — Unknown member in the filter gives an empty list
  Given a well-formed member id that no member has,
  When the client requests the task list filtered by it,
  Then the response is a success with no items and itemCount 0, not an error.

- **AC-BE-64** — Subtasks have their own assignee and appear in the assignee filter
  Given a parent assigned to member A with one subtask assigned to member B and one unassigned subtask,
  When the client gets the subtasks and then requests the list filtered by member B,
  Then each subtask shows its own assignee, unaffected by the parent's; the member B list returns that subtask (showing its parent) even though it is not a top-level task, and does not return the parent.

- **AC-BE-65** — Search in the task list
  Given tasks "Fix login" (description empty), "Write docs" (description "login page notes"), "Plan sprint" and "Логін сторінка",
  When the client requests the task list with search "LOGIN", then the same search with a status and pages, then with search "ЛОГІН", then with an empty search,
  Then the first returns the first two tasks (the text is found in the title or description, ignoring letter case, anywhere in the text) and itemCount and pageCount count only them; the second also respects the status and pages; "ЛОГІН" returns "Логін сторінка"; the empty search behaves like no search (Q-22).

- **AC-BE-66** — The list without a parent filter shows top-level tasks with their subtask count
  Given a top-level task with two subtasks and a top-level task without subtasks,
  When the client requests the list with no parent filter,
  Then it returns only the two top-level tasks, the first showing 2 subtasks and the second 0, and itemCount is 2 (Q-5).

- **AC-BE-67** — Empty update is rejected
  Given an existing task,
  When the client sends an update with no fields (or only fields the task does not have or the server owns),
  Then the response is 400, an error with the validation code, and the task, including its updated date, is unchanged (Q-4).

- **AC-BE-68** — An update cannot change the parent
  Given a subtask of parent P, another top-level task Q, and a top-level task T,
  When the client updates the subtask to have parent Q or no parent, and updates T to have parent P,
  Then each of these updates gets 400, an error with the validation code that names `parentId`; all three tasks keep their original parent (none, or P), nothing else in them changes, and the subtask counts of P and Q are unchanged (Q-4, Q-23).

- **AC-BE-69** — Search in the member list
  Given members "Anna", "Joanne", "Boris" and "Ольга",
  When the client requests the member list with search "ANN", then with search "ОЛ", then with an empty search,
  Then the first returns "Anna" and "Joanne" (the text is found in the name, ignoring letter case, anywhere in the name) in the order of AC-BE-46 with itemCount 2; "ОЛ" returns "Ольга"; the empty search returns all four (Q-22).

- **AC-BE-70** — Get one team member
  Given a member "Anna", a well-formed member id that no member has, and the malformed id `abc`,
  When the client requests one member by each of these ids,
  Then the existing id returns that member with its id, name and created date, the same as in the member list; the unknown id gets 404, an error with code `NOT_FOUND` that says the member was not found; `abc` gets 400, an error with the validation code that names the id. Reason: a client showing a task's assignee must be able to fetch just that member without paging through the whole team.

- **AC-BE-71** — Create with the parent explicitly set to none is rejected
  Given a create request whose parent is explicitly set to none,
  When the client sends it,
  Then the response is 400, an error with the validation code that names `parentId`, and no task is created; a create that leaves the parent out makes a top-level task.

- **AC-BE-72** — A task created without a description has an empty description
  Given a create request with a title and no description,
  When the client creates the task and then gets it,
  Then both responses show the description as an empty text, not as missing.

- **AC-BE-73** — Page numbers sent as text are accepted
  Given 5 tasks and 3 members,
  When the client requests the task list and the member list with page "2" and perPage "2" written as text, as a query string sends them,
  Then each response is the same as for page 2 and perPage 2 sent as numbers.

- **AC-BE-74** — Search length is limited
  Given a search text of 256 characters and one of exactly 255 characters,
  When the client requests the task list and the member list with each,
  Then the 256-character search gets 400, an error with the validation code that names the search field; the 255-character search succeeds.

- **AC-BE-75** — Search treats every character literally
  Given tasks "Done 100%", "snake_case name", "path\to" and "Plan sprint", and members "Anna" and "Boris",
  When the client searches the task list for "%", then "_", then "\", searches the member list for "%", and separately searches the task list and the member list with a text containing a control character (for example the NUL character),
  Then each task search returns only the one task containing that character, and the member search returns no members — a character never matches all items; a search containing a control character gets 400, an error with the validation code that names the search field, and no list.

- **AC-BE-76** — Member names with hyphens and apostrophes are stored, ordered and found
  Given members "Дарина", "Дар'я", "Анна-Марія", "Мар’яна" and "Борис" created one after another,
  When the client creates each, lists the members and searches the member list for "дар",
  Then every create succeeds and shows the name exactly as sent (only surrounding spaces removed); the list is Анна-Марія, Борис, Дар'я, Дарина, Мар’яна (the apostrophe before any letter); the search returns "Дар'я" and "Дарина"; no request fails with a server error.

- **AC-BE-77** — Names that differ only in the apostrophe form are the same name
  Given a member "Мар'яна" (with `'`),
  When the client creates "Мар’яна" (with `’`) and, separately, "Марʼяна" (with `ʼ`) — with or without the confirmation of AC-BE-61,
  Then no member is created; each request gets 409, an error with code `MEMBER_NAME_TAKEN` that carries the existing member "Мар'яна", as in AC-BE-59.

- **AC-BE-78** — Search with any apostrophe form finds all three forms
  Given tasks titled "Дзвінок Мар'яні", "Дзвінок Мар’яні" and "Дзвінок Марʼяні", a task "Дзвінок Марині", and a member "Мар'яна",
  When the client searches the task list for "мар'", then "мар’", then "марʼ", and searches the member list with each of the three,
  Then every task search returns exactly the three apostrophe tasks with itemCount 3, and every member search returns "Мар'яна".

- **AC-BE-79** — Member list in reverse alphabet order
  Given members "Борис", "Анна", "Anna" and "Olga",
  When the client requests the member list sorted by name descending,
  Then it lists Olga, Anna, Борис, Анна — exactly the reverse of the ascending order of AC-BE-46.

- **AC-BE-80** — Invalid member list parameters are rejected
  Given a member list request with an unknown sort key (for example `createdAt`), an unknown sort order, a page or perPage of zero or less, or a non-number page or perPage,
  When the client sends it,
  Then the response is 400, an error with the validation code that names the parameter.

- **AC-BE-81** — A port below 1024 stops startup
  Given a `.env` with `API_PORT=80`, and separately one with `API_PORT=1024` (a free port),
  When the reviewer starts the API with each,
  Then the first exits with a non-zero code before listening, and the message names `API_PORT` and the allowed range; the second starts and listens on port 1024.

- **AC-BE-82** — Schema changes keep existing data
  Given a database created by an earlier version of this task's API, holding members, tasks with subtasks and tasks with assignees,
  When the reviewer starts the current API on it,
  Then it starts without errors; every member, task, subtask link and assignment is still there with the same values; and the duplicate rule of AC-BE-59 and AC-BE-77 applies to the members created before the upgrade.
  Exception: if the earlier database holds members whose names are equal ignoring letter case or apostrophe kind, the API logs one error entry identifying those members by id, exits with code 1, does not listen, and the database is unchanged.

- **AC-BE-83** — A failing schema change stops startup
  Given a pending schema change that cannot be applied to the database,
  When the reviewer starts the API,
  Then the API logs one error entry naming the failure, exits with code 1 and does not listen.

- **AC-BE-84** — No cross-site access is allowed
  Given the API running,
  When a client sends a request that names another site as its origin, and separately a cross-site preflight request,
  Then neither response carries a header that allows cross-site access (no `Access-Control-Allow-Origin`).

- **AC-BE-85** — Equal creation dates have a stable order
  Given tasks with the same creation date-time (and, separately, the same priority and the same creation date-time),
  When the client requests the list sorted by creation date, and by priority, several times and page by page,
  Then those tasks always come in the same order, by id, and consecutive pages neither repeat nor skip any of them.

- **AC-BE-86** — An unexpected failure is logged without user text
  Given the API running and an unexpected server failure during a create request (for example the database becoming unavailable),
  When the client creates a task with a title and description,
  Then the client gets 500, an error with code `INTERNAL_SERVER_ERROR` and no internals (AC-BE-43); the server log has one error entry for it that names the kind of error, and the entry contains neither the title, the description nor any other value from the request.

- **AC-BE-87** — Unknown route answers in the error shape
  Given the API running,
  When the client requests a route the API does not have, with any method,
  Then the response is 404, a JSON error with code `NOT_FOUND` in the same error shape as every other failure — no HTML page and no framework name.

- **AC-BE-88** — A body that is not JSON is refused
  Given the API running,
  When the client sends a create or an update whose body is not JSON (for example a form submission), and separately the same create with a JSON body, once with the media type written as `application/json` and once as `APPLICATION/JSON`,
  Then the non-JSON request gets 415, an error with code `UNSUPPORTED_MEDIA_TYPE`, and nothing is stored or changed; the JSON request is accepted as before and stored exactly as sent in both cases — the media type is matched regardless of letter case.

## Phases
Each phase is reviewed and committed on its own. Order: style first so every later phase is linted; contract before backend (contract first); configuration and storage before the routes that need them; HTTP hardening last, over the full set of routes.

Each step is one implementer brief and ends at a checkpoint the engineer can observe before the next step starts. Unit tests are written in the step whose behaviour they cover.

### Phase 1 — Shared code style and TypeScript configs
Goal: one shared style and one set of TypeScript settings for the workspace, enforced on api and contract.

#### Step 1.1 — Shared TypeScript settings
Move the shared TypeScript settings into a workspace package that every package uses; drop the settings only needed for Node's own type stripping. Lint tools stay out of the root dependencies.
Delivers: AC-BE-04.
Checkpoint: `npm install` twice on a clean clone, lockfile unchanged; `npm run typecheck` passes for web, api and contract.

#### Step 1.2 — Shared lint rules
Add the shared lint rules as a workspace package used by api and contract, and the root `npm run lint`; bring existing code to the rules.
Delivers: AC-BE-01, AC-BE-02.
Checkpoint: `npm run lint` passes; adding a console call in api and an unused variable in contract makes it fail and name both.

#### Step 1.3 — Shared formatting
Add the shared formatting settings and the root `npm run format:check`; format the existing code.
Delivers: AC-BE-03.
Checkpoint: `npm run lint` passes; a single-quoted string makes it fail and name the file and the formatting rule.

Code review of the phase, then commit.

### Phase 2 — Contract (reviewed by both code reviewers)
Goal: the API is fully described before any backend code.

#### Step 2.1 — Shared pagination and the tasks contract
Define the shared page options and page response used by every paginated list; the task with its values and limits; list (status and parent filters, sort, pages, search), get, create, update and delete with their inputs, outputs and error codes.
Delivers: AC-BE-05.
Checkpoint: read the contract and its module doc; `npm run typecheck` passes in both apps.

#### Step 2.2 — Members and assignees contract
Define the team member with a paginated list and create (duplicate refusal, similar-member suggestions, the confirmation to create anyway), the optional assignee on a task and the assignee filter with "unassigned"; the error codes these return; update the contract module doc.
Delivers: AC-BE-45, AC-BE-70.
Checkpoint: read the contract and its module doc, including the proposed error code names (Q-13); `npm run typecheck` passes in both apps.

Code review of the phase, then commit.

### Phase 3 — Configuration, server, persistence and migrations
Goal: a runnable API that refuses bad configuration, listens locally, logs requests and owns its database.

#### Step 3.1 — Configuration checked at startup
Validate every required variable at startup and stop with a message naming each missing or invalid one, without printing secret values.
Delivers: AC-BE-07, AC-BE-08, AC-BE-81.
Checkpoint: start the API without `OPENAI_API_KEY`, then with `API_PORT=abc`, then with `API_PORT=80` — each exits with a non-zero code and names the variable; `API_PORT=1024` starts.

#### Step 3.2 — Server, `npm run dev` and request logs
Replace the stub with a server started by `npm run dev` that listens on the configured local host and writes one structured log entry per request.
Delivers: AC-BE-06, AC-BE-09, AC-BE-12.
Checkpoint: `npm run dev` logs host and port; a request through `127.0.0.1` gets an answer and one log entry, a request through the machine's network address is refused.

#### Step 3.3 — Database and migrations
Open the database at the path resolved from the repository root and apply migrations at startup, without touching existing data.
Delivers: AC-BE-10, AC-BE-11, AC-BE-83.
Checkpoint: start from the repository root and from the api folder with no database — one database file appears at the configured path; restart — it starts and the database is kept; a schema change that cannot be applied is logged and the API exits with code 1.

Code review of the phase, then commit.

### Phase 4 — Tasks and team members: service and routes, with unit tests
Goal: the tasks behaviour of the assignment and team members with assignees, served over the contract.
Members join this phase rather than a new one: they use the same storage, validation and list behaviour as tasks, and the assignee is a task field.

#### Step 4.1 — Task create, get, update, delete
Tasks with server-owned id and dates, trimmed and length-checked fields, defaults, partial update, empty update refused, parent not changeable, not found and malformed id; unit tests.
Delivers: AC-BE-13 … AC-BE-23, AC-BE-67, AC-BE-68, AC-BE-72.
Checkpoint: create, get, update and delete a task by HTTP requests (delete answers 204); send an empty title, a 201-character title, `status=DONE`, an unknown id and `abc` as id; create without a description; update task A with task B's id in the body; `npm run test` passes.

#### Step 4.2 — Subtasks
Create a subtask under an existing top-level task; parent must exist; only one level; deleting a parent deletes its subtasks; unit tests.
Delivers: AC-BE-24 … AC-BE-27, AC-BE-71.
Checkpoint: create a parent with two subtasks, try a subtask of a subtask, an unknown parent and a parent set to none, delete the parent and get the subtasks; `npm run test` passes.

#### Step 4.3 — Task list: filters, sort, pages, search; persistence
Top-level list with subtask counts, status and parent filters, sort by priority or creation date in both orders with the default and tie-break, page meta, default and maximum page size, search in title and description; data kept across restarts; unit tests.
Delivers: AC-BE-28 … AC-BE-38, AC-BE-65, AC-BE-66, AC-BE-73, AC-BE-74, AC-BE-75, AC-BE-85.
Checkpoint: with a dozen tasks, request pages 1–3 with perPage 5, sort both ways, filter and search (including "%", "_" and a 256-character search); request perPage 101; restart `npm run dev` and compare the list; `npm run test` passes.

#### Step 4.4 — Team members
Paginated member list by name A→Z with search; create with trimmed name of at most 40 characters; exact duplicate ignoring case refused with the existing member; close match (edit distance up to 2) answered with suggestions unless confirmed; unit tests.
Delivers: AC-BE-46 … AC-BE-49, AC-BE-59, AC-BE-60, AC-BE-61, AC-BE-69, AC-BE-70, AC-BE-76 … AC-BE-80, AC-BE-82.
Checkpoint: create "Anna", then try "anna", "Ana" (with and without confirmation) and "Andrew"; create "Мар'яна", then try "Мар’яна" and "Марʼяна", and search with each apostrophe; list members with perPage 2, both orders, Ukrainian and Latin names, and search "ann"; get a member by id, an unknown id and `abc`; start the API on a database from before the step and compare its data; `npm run test` passes.

#### Step 4.5 — Assignees and the assignee filter
Optional assignee on tasks and subtasks, which must be an existing member and can be removed; filter by a member (any task level) or "unassigned", combined with the other list options; no authentication and no current user; data kept across restarts; unit tests.
Delivers: AC-BE-50 … AC-BE-58, AC-BE-62, AC-BE-63, AC-BE-64.
Checkpoint: assign a task and a subtask to different members, remove one assignee, filter by each member, by "unassigned" and by an unknown member id; restart and repeat; `npm run test` passes.

Code review of the phase, then commit.

### Phase 5 — HTTP security and error mapping
Goal: the HTTP surface is safe and every failure looks the same to a client.

#### Step 5.1 — Security headers, body limit, rate limit
Standard security headers on every response; bodies above 100 KB refused; 100 requests per minute per client address, then 429.
Delivers: AC-BE-39, AC-BE-40, AC-BE-42, AC-BE-84, AC-BE-88.
Checkpoint: read the response headers of a successful and of each failing request; send a 200 KB body on create and update and a valid body just under 100 KB; send a streamed body over the limit and a form-encoded create; send a request naming another site as its origin and a cross-site preflight; send 101 requests within one minute, then wait a minute and send one more.

#### Step 5.2 — One error shape without internals
Every failure — validation, not found, too large, malformed body, rate limited, unknown route, unexpected — answers with the contract's error shape and a stable code, never internals; unexpected failures are logged with details on the server.
Delivers: AC-BE-41, AC-BE-43, AC-BE-86, AC-BE-87.
Checkpoint: send a broken JSON body, request an unknown route, trigger each listed failure including an unexpected one during a create, and read the bodies and the server log (no title or description in it).

#### Step 5.3 — API module doc
Write the API module doc: purpose, public routes, dependencies, invariants.
Delivers: AC-BE-44.
Checkpoint: read the doc and compare each statement with the running API.

Code review of the phase, then commit.

## Decisions
- 2026-11-28 — Flow: Full (new dependencies, DB and migrations, contract change, security surface).
- 2026-11-28 — Tests: Vitest (as in `rules/backend/testing.md`).
- 2026-11-28 — Running TypeScript: a library (`tsx`, watch mode for dev), not Node's native type stripping — the engineer prefers an established practice without stripping's limits (no enums or parameter properties, `.ts` import extensions). The stripping-specific settings from 0001 (`erasableSyntaxOnly`, `.ts` import extensions) can be dropped.
- 2026-11-28 — Lint is set up in this task: shared `packages/tsconfig` (the base config moves there) and `packages/eslint-config` + Prettier. Taken from the engineer's reference projects: typescript-eslint type-checked rules, `consistent-type-imports`, import sorting, `no-console`, unused vars with `_`, FSD boundaries via `import/no-restricted-paths` (for web in 0003; settles "Steiger vs boundaries"), shared Prettier settings (printWidth 120, double quotes, trailing commas). Not taken: `no-explicit-any: off`, exception lists. Lint tools are never root dependencies (root devDependencies broke the second `npm install` in 0001). The engineer checks the result after implementation.
- 2026-11-28 — Logger: pino.
- 2026-11-28 — IDs: UUID v7 from the `uuid` library (time-ordered, good for the primary-key index; `crypto.randomUUID()` only gives v4). Version must not be affected by GHSA-w5hq-g745-h8pq (fixed in 11.1.1 / 12.0.1 / 13.0.1).
- 2026-11-28 — ~~Pagination: offset/limit with a maximum limit and `total`~~ (replaced by the bound-core page shape below). Cursor pagination deliberately not implemented: data volumes are small, so it would be over-engineering.
- 2026-11-28 — Carried from 0001: replace `apps/api/src/index.ts` with `app.ts` / `server.ts`; `DATABASE_PATH` resolves against the repo root.
- 2026-11-28 — Users: option A — team members without authentication. A member is data (name), not an identity; the assignment says no auth is needed. Any member can add a new member. On first open the app asks who you are: pick yourself from the list or add yourself; the choice is a view preference stored on the client side (UI in 0003), not a security boundary. A task has an optional assignee; the list can be filtered by assignee (enables "my tasks" and per-person planning for agent A). Rejected: browser fingerprint + invite code (unreliable, spoofable, a tracking technique, almost auth-sized work without auth guarantees); invite-code login and full auth — documented as possible next steps, not done now.
- 2026-11-28 — Pagination follows the engineer's reference project bound-core (`src/common/dto/page-*.dto.ts`), adapted to zod 4 + oRPC in the contract: shared page options (page, perPage, sort key, sort order, optional search) and a shared page response (`data` + `meta`: page, perPage, itemCount, pageCount, hasPreviousPage, hasNextPage), reused by tasks and members. This replaces the earlier offset/limit + total wording; cursor pagination stays out (small data).
- 2026-11-28 — Members: names unique ignoring case; on an exact or close match (Levenshtein distance) the user is offered the existing profile instead of a duplicate. Levenshtein is a few lines of own code, not a dependency (unless the engineer decides otherwise). Rename and delete of members are out of scope.
- 2026-11-28 — All open questions answered (see Open questions); AC and phases to be finalised by the analyst with these numbers.
- 2026-11-28 — Work split: every phase is split into short steps, each with its AC and a checkpoint for the engineer; code review after every phase.
- 2026-11-28 — AC (69) and the phase/step plan approved by the engineer; Q-23 and Q-24 answered.
- 2026-11-28 — Clean-copy checks (fresh `npm install`, lockfile unchanged) run once at the end of each phase; steps use the working tree.
- 2026-11-28 — Step 1.1 review: a preset with one consumer is not shared — web tsconfig inlined, `packages/tsconfig/web.json` removed; rule "shared only when shared" added to code-style.
- 2026-11-28 — `pnpm audit`: GHSA-g3hv-75wg-m249 (moderate, minimatch <11.0.1 — glob pattern DoS) via `typescript-eslint` 8.72.2. Accepted temporarily: dev-only tool, patterns come from our config. eslint already moved to 10.15.0 (fixed minimatch). The fix in typescript-eslint 8.73.0 passes `minimumReleaseAge` on 2026-12-01 → upgrade then and re-run `pnpm audit`. No override, no policy exception.
- 2026-11-28 — Formatting: Prettier dropped after step 1.3 review. Formatting rules live in ESLint through `@stylistic/eslint-plugin` (same style as the references: printWidth 120, double quotes, trailing commas, semicolons, 2 spaces) — one tool, one command (`npm run lint`, `--fix` to apply). Reason: only TS/JS needs formatting; a separate Prettier needed duplicate scripts and a workaround to reach root files. Supersedes Q-10 (separate `format:check`) and the Prettier part of the lint Decision; AC-BE-03 now means `npm run lint` reports formatting violations. Root markdown and JSON configs are not auto-formatted.
- 2026-11-28 — Phase 1 review triage: F1, F2, F4, F6 fixed; F3 — web keeps `@packages/eslint-config` and `eslint` (used from 0003, web preset added then); F5 — `eslint` is a peerDependency of `@packages/eslint-config` (exact pin stays in the consumers).
- 2026-11-28 — Phase 1 review round 2: R2-F1 — the `eslint` peer stays an exact pin (no `^10`): dependency versions are always exact; bumps are analysed first and done in every place together, so no accidental update pulls in a vulnerable patch. R2-F2 — fixed in phase 1 (JS globs, `no-console` everywhere). R2-F3 — root `*.config.ts` files go into the package tsconfig `include` when Phases 3–4 add them (then `allowDefaultProject` can be dropped).
- 2026-11-28 — Phase 1: no third review round after the R2-F2 fix (engineer).
- 2026-11-28 — Id input in the contract (path ids, `parentId`, `assigneeId`): validated as any well-formed UUID (`z.uuid()`), not as v7 specifically. Reason: a malformed id is refused with 400 at the boundary, without a database query; the generator version (v7) stays a backend detail, so the contract does not change if the generator does. A well-formed UUID that does not exist → 404.
- 2026-11-28 — Step 2.1 open points: `SUBTASK_DEPTH` answers 409 (the request is well-formed; it conflicts with the existing tree — the same request under a top-level parent succeeds; keeps 400 for field validation only). Search limited to 255 characters (bound-core); no upper bound on `page` (a page past the end returns empty `data`). `page` / `perPage` accept a number or a numeric string (query strings; smart coercion is not used). Delete answers 204 without a body. A missing description is stored as `""`; the response always carries a string (Step 4.1).
- 2026-11-28 — Step 2.2 (Q-13 and open points): error codes `BAD_REQUEST` 400, `NOT_FOUND` 404, `SUBTASK_DEPTH` 409, `MEMBER_NAME_TAKEN` 409, `SIMILAR_MEMBERS` 409 (both member errors conflict with existing data, like `SUBTASK_DEPTH`). The confirmation flag is `confirmSimilar` (default `false`; never overrides an exact duplicate). `data.member` / `data.suggestions` carry the full member, not a second shape. An unknown assignee answers `NOT_FOUND` like an unknown task or parent (AC-BE-51); the message says which.
- 2026-11-28 — Phase 2 review triage (engineer):
  - BE-F1: on `/<module>/{id}` routes the id comes only from the path; the body never carries it (it would only duplicate the path). Implemented with oRPC `inputStructure: "detailed"` (`{ params: { id }, body }`), because in compact mode a body `id` would be merged over the path one. Phase 4 confirms with one HTTP request (`PATCH /tasks/A` with `id` B in the body changes A or is refused, never B).
  - BE-F2 = FE-F3: a task can be created without an assignee, so `assigneeId: null` on create is accepted (same as update); a 400 there would be a bug.
  - FE-F1: option (a) — exported `*Input` types stay the parsed shape (`z.infer`); the module doc says callers use `z.input<typeof …Schema>`.
  - FE-F4: invalid — entities are linked by id, data is never copied from one entity into another (an assignee name stored in a task goes stale after a rename). Rule added to `contracts.md` / `db-drizzle.md` and to both code reviewers' checklists.
  - Valid and fixed with the above: BE-F3 (search is a literal substring; LIKE wildcards escaped by the backend — doc invariant, tested in 4.3/4.4), BE-F4 = FE-F6 (module doc), FE-F2 (consumers key queries on the parsed input — doc line). FE-F5 (typed errors need the exact `data` payload) → checks in Steps 4.4 and 5.2.
  - Comments in the contract: only for behaviour the code does not make clear (self-documenting code).
- 2026-11-28 — Contract layout (engineer): every schema in a folder per entity or concern (`schemas/task/`, `schemas/member/`, `schemas/pagination/`), files split by role (`constants`, `fields`, `schema`, `inputs`, `types`, `index.ts` with named exports); `contracts/` stays flat. Names are entity first (`TASK_MAX_TITLE_LENGTH`, `TASK_UNASSIGNED_FILTER`, `PAGINATION_MAX_PER_PAGE`, `taskCreateInputSchema`, `TaskCreateInput`, `taskSubtaskDepthError`). Defaults are named constants from the enums; the updatable-fields list is derived from the update body schema. Recorded as rules in `code-style.md` and `contracts.md` and in both code reviewers' checklists.
- 2026-11-28 — Phase 2 review round 2 triage (engineer):
  - BE-F1 / Q-13: transport error codes named now (doc + Decisions, not declared per route): `PAYLOAD_TOO_LARGE` 413, `TOO_MANY_REQUESTS` 429, `INTERNAL_SERVER_ERROR` 500; malformed JSON → `BAD_REQUEST` without `data.issues`. Declared in code in Step 5.2.
  - BE-F2 = FE-F3: field schemas bound to a limit (`taskTitleSchema`, `memberNameSchema`) live in `<entity>.inputs.ts` — `constants.ts` imports the enums from `fields.ts`, so `fields.ts` importing limits would be an import cycle. Rule in `contracts.md` amended.
  - BE-F3: create takes no `null` parent — omit `parentId` for a top-level task (doc line).
  - FE-F1: `members.get` (`GET /members/{id}`, detailed `{ params }`, `NOT_FOUND`) added — team size is unknown, the app is built to scale, so web must not page through all members to show an assignee. New AC for the analyst; backend in Step 4.4.
  - BE-F5: both entities export their default sort constants (`MEMBER_DEFAULT_SORT_KEY` / `MEMBER_DEFAULT_SORT_ORDER` like the task ones) — web uses them to keep default sorting out of URLs.
  - L-1 approved (pagination factory takes the sort-key enum schema). L-2: no `export *` anywhere, root `src/index.ts` included — only named exports form the public API. L-3: comment above `taskUpdatableFieldsShape` removed.
  - Valid: BE-F4 = FE-F4 (issue paths prefixed with `body` / `params` on `{id}` routes — doc), BE-F5 = FE-F6 (doc lists `TaskStatus`, `TaskPriority`, 255). Invalid: FE-F2 (web dependency for `z.input` → 0003 plan), FE-F5 (decided in Step 2.2).
- 2026-11-28 — Phase 3 dependencies installed by the engineer (exact pins, `apps/api`): express 5.3.0, @orpc/server 1.16.2, @orpc/openapi 1.16.2 (same as @orpc/contract), drizzle-orm 0.45.4, pino 10.4.0, pino-http 11.0.0, zod 4.6.7, helmet 8.3.0, express-rate-limit 8.7.4 (8.7.5 younger than 14 days); dev: tsx 4.23.15, drizzle-kit 0.31.11, @types/express 5.0.6. `allowBuilds: esbuild` (postinstall of tsx / drizzle-kit's esbuild). Not taken: dotenv (Node `--env-file` / `process.loadEnvFile()`), cors (CORS off), body parsers (oRPC parses bodies), a SQLite driver (`node:sqlite`).
- 2026-11-28 — `pnpm audit`: GHSA-67mh-4wv8-2f99 (moderate, esbuild <=0.24.2 — its dev server answers requests from any site) via `drizzle-kit` 0.31.11 → deprecated `@esbuild-kit/esm-loader` → esbuild 0.18.20. Accepted: `drizzle-kit` is a dev-only migration generator, `esbuild serve` is never run, the esbuild used by tsx and drizzle-kit itself (0.28.2 / 0.25.12) is not affected. No override. Re-check when a drizzle-kit release drops `@esbuild-kit`.
- 2026-11-28 — Database setup is deliberately minimal for this test assignment: a SQLite file through the built-in `node:sqlite`, migrations applied at API startup, no Docker, so the reviewer runs the app with `npm install` only. A commercial project or one meant to grow would take a different approach (engineer); this is input for the README "Рішення і компроміси" section, which the engineer writes.
- 2026-11-28 — Backend architecture (engineer): OOP and SOLID with NestJS patterns. Services, repositories, adapters, ConfigService and the logger are `@injectable()` classes; dependency injection through an inversify container (inversify 8.3.0 + reflect-metadata 0.2.2, installed by the engineer; chosen over tsyringe for `ContainerModule` ≈ Nest module and active maintenance; manual DI was offered and not chosen). esbuild (tsx, Vitest) emits no decorator metadata, so every constructor parameter has an explicit `@inject(token)`; `experimentalDecorators` on in the api tsconfig. One `ContainerModule` per module, `container.ts` the only composition root, no `container.get` inside classes; unit tests build classes with fakes. Rule: `backend/architecture.md`.
- 2026-11-28 — Config (engineer): `ConfigService` with a typed `get(key)` (Nest-like; types from the zod schema). Validation runs once on creation, so `get` never fails (no `getOrThrow`); on invalid config the entry point prints the names and reasons (never values) and exits non-zero. `pnpm audit` after inversify: no new advisory.
- 2026-11-28 — Dev runner explicitly approved by the engineer: `tsx` (`tsx watch` for dev). Correction: the earlier "Running TypeScript" entry recorded `tsx` as the main session's recommendation, not as the engineer's decision — the engineer had asked only for a library without TypeScript limits. Rejected: nodemon + ts-node (ts-node unmaintained since 2023-12, ESM loader issues on Node 24+), nodemon + tsx (duplicates `tsx watch`), `tsc --watch` + `node --watch` (build output and two processes). Explicit `@inject(token)` on every constructor parameter is required regardless of the compiler: the dependency is visible to the engineer reading the code. `CONFIG_REPO_ROOT` stays `resolve(import.meta.dirname, "../../../..")` — a marker-file search would be needless logic.
- 2026-11-28 — Phase 3 (engineer): `CONFIG_API_PORT_MIN` / `CONFIG_API_PORT_MAX` / `CONFIG_API_PORT_MESSAGE` (limits of `API_PORT`, not ports of the app); the lower limit is 1024 (ports below need root on Linux, so the error shows at the config check, not at `listen`). `appModule` lives in `app.module.ts`. Database: `tasks.assignee_id` ON DELETE SET NULL (a task survives a future member deletion as unassigned), `tasks.parent_id` ON DELETE CASCADE (AC-BE-27); unique index on `lower(members.name)` as a backstop for AC-BE-59 (ASCII-only fold; the service check is the rule). R2-F3 closed: `allowDefaultProject` removed from the shared ESLint config, `drizzle.config.ts` in the api tsconfig `include`. A failing migration is logged and exits 1. Phase 4 note: the proxy adapter uses one connection — a transaction must not await other work between BEGIN and COMMIT.
- 2026-11-29 — Phase 3 review triage (engineer): D-1 fix now — migrations run with `foreign_keys=OFF` outside the transaction, `foreign_key_check` before COMMIT, ON again in `finally` (drizzle-kit table recreates would otherwise wipe assignments / subtasks; confirmed by the verifier); test in Step 4.1 with Vitest. D-2 every startup failure is logged through pino and exits 1. D-3 `members_name_idx` decided in Step 4.4. D-4 one prefix in `db/`: `db.*` (`DbAdapter`, `DbClient`, `dbModule`, `DB_*`). D-5 DB file permissions left as is, noted for the security audit (`.work/security-audit-notes.md`). D-6 `allowBuilds` scoping left until drizzle-kit drops `@esbuild-kit`. Also fixed now: F2 (`migrationsTable` passed explicitly), F5 (serializer typed `pino.SerializedRequest`), comments C-1 and C-2 removed, C-3 kept. Carried: F3 → Step 4.1 and `db-drizzle.md`, SEC-V1 / SEC-V2 → Step 5.2 (`.work/0002-tasks-api/carry-over.md`).
- 2026-11-29 — Phase 4 dependencies installed by the engineer (exact pins, `apps/api`): uuid 14.0.3 (GHSA-w5hq-g745-h8pq affects only <11.1.1, 12.0.0, 13.0.0 — 14.x is not affected; we use `v7()` without `buf`); dev: vitest 5.1.0 (5.1.1 / 5.1.2 younger than 14 days), vite 7.3.8 as Vitest's required peer — Vite 7 transforms TypeScript with esbuild like `tsx`, so the parameter decorators behave the same in tests and dev (Vite 8's oxc transform not verified for them). Not taken: coverage, `unplugin-swc` (explicit `@inject`, no decorator metadata needed). fsevents 2.3.3 installed without an `allowBuilds` entry. `pnpm audit`: no new advisory.
- 2026-11-29 — Step 4.1 (engineer): `updatedAt` stays `clock.now()` (no same-millisecond guard — not reachable through HTTP, Invariant 8). Renamed import `v7 as generateId` replaced by `v7` (no renamed imports). Comments trimmed to the non-obvious ones (subtask-count subquery, `null` removes the assignee, no `express.json()`); step markers go with the stubs. Implementers check their own code through the `package.json` scripts with pnpm (`pnpm --filter <package> typecheck | lint | test`); `npx` stays denied — agent definitions and `dependencies.md` updated after a third `npx` attempt in Step 4.1.
- 2026-11-29 — Step 4.2 (engineer): repository tests on a real temporary SQLite file are kept and are now the rule where logic lives in SQL (`testing.md` updated) — a fake repository missed the broken `subtaskCount` subquery in Step 4.1. A parent deleted between the lookup and the subtask insert is not guarded (single-user run, Invariant 8).
- 2026-11-29 — Step 4.3 (engineer): case-insensitive search must work for Ukrainian, not only ASCII — the adapter registers a deterministic `unicode_lower` SQL function through `node:sqlite` and search compares `unicode_lower(column) LIKE unicode_lower(?)` (done in Step 4.4 together with members); the member duplicate check is Unicode-aware in the service, the `lower(name)` unique index stays an ASCII-only backstop. Unused indexes (`tasks_priority_idx` — the priority sort is a CASE expression; `members_name_idx`, D-3) are settled in Step 4.4: dropped with one migration if still unused. The assignee filter answering 500 until Step 4.5 is accepted.
- 2026-11-29 — Step 4.4 (engineer): member list A→Z follows the alphabet, Ukrainian included — a deterministic `alphabet_sort_key` SQL function (fixed order: Ukrainian alphabet, then Latin; other characters after, by code point) is registered in the adapter and the list orders by it, then id (done in Step 4.5); `node:sqlite` has no collation API. The duplicate / similar-name check loads all members (Levenshtein cannot use an index) — fine for teams up to a few thousand, revisit for large teams. Unused `members_name_idx` and `tasks_priority_idx` dropped by migration `0001_drop_unused_indexes`.
- 2026-11-29 — Phase 4 review (engineer's own review + triage):
  - oRPC behind `@packages/contract`: entry points `./server` (`implement`, OpenAPI handler; `apps/api` only) and `./client` (0003); `@orpc/server` / `@orpc/openapi` move from `apps/api` to `packages/contract` (engineer installs); apps never import `@orpc/*`; ESLint forbids `./server` in web.
  - Repositories: no interface and no token for a single implementation — `MembersRepository` / `TasksRepository` classes in `members.repository.ts` / `tasks.repository.ts` (own tokens), fakes `implements` the class; no library names in file or class names.
  - OOP option (a): classes for logic with domain meaning — `PaginationMeta` value object (as bound-core `PageMetaDto`), `MemberNameMatcher`, `ContractErrorMapper`, `LikePattern`, `AlphabetSortKey`; free functions only for trivial SQL fragment builders.
  - Errors: `DomainError` with a stable `code` (= contract code) and `data`; module errors in `<name>.errors.ts`; `ContractErrorMapper` in `shared/errors/contract-error.mapper.ts`; one shared router wrapper (F2, F3).
  - Member name checks in the database (supersedes "load all members"): `members.name_normalized` (trim + `toLowerCase()`, Unicode) with a UNIQUE index for the exact duplicate; `name_length` indexed as a candidate pre-filter (Levenshtein ≤ 2 ⇒ length within ±2); at most 5 suggestions, nearest first then alphabet (contract unchanged — AC-BE-60 holds). One migration, existing rows filled in it.
  - Triage: F6 space, hyphen, apostrophe sort before letters; F4 accepted ("Member not found" when both ids are unknown); SEC-S1 accepted, search cost bound documented in Step 5.3 and README; L-1 invalid; L-2 `lint:fix` scripts in api and contract; F5, F7, F8, F9, SEC-V2 fixed now; F1 + SEC-V1 → Step 5.2 (`onError` interceptor on the OpenAPI handler + safe serializer).
  - AC and tests audit after the fixes: `task-analyst` (AC vs needs) and `backend-code-reviewer` (AC → test mapping), fresh context.
  - Harness: rules and both reviewer checklists now cover library imports through our layers, library names in our names, single-implementation interfaces, functions vs classes, unbounded reads.
- 2026-11-29 — Phase 4 fixes (engineer): test fakes of repository classes use `implements Pick<Repo, keyof Repo>` and an `as unknown as Repo` cast — only in tests (a class with private members cannot be `implements`-ed; no interface by decision). Similar-name candidates (`name_length` ±2, indexed) are not capped — a cap could miss a real match; the bound is documented with the search cost in Step 5.3 / README. The sort alphabet puts space, `-`, `'`, `’`, `ʼ` before letters (Ukrainian names use all three apostrophes); apostrophes must not break SQL — checked in the AC/tests audit. Migration `0002_members_name_normalized` (new, unapplied) was rewritten by hand into the table-recreate form because SQLite cannot add a NOT NULL column to a table with rows; it calls `unicode_lower`, so it runs only through `DbAdapter`.
- 2026-11-29 — AC and tests audit (engineer): T1 contract schema tests are not added now (revisit if needed). Apostrophes `'`, `’`, `ʼ` are one character for member names and search: folded in `name_normalized` (exact duplicate) and in search on both sides (migration 0002 is unapplied and is corrected). A-26 multi-status filter → task 0006. A-24 ESLint ban of `@packages/contract/server` in web → task 0003. A-25 "no CORS allow header" → Phase 5 AC. Already decided, AC text only: create with `parentId: null` → 400 (BE-F3); equal creation dates are ordered by id. T2–T11 fixed in Phase 4; AC drift, gaps, contradictions and Phase 5 wording updated by the analyst from `.work/0002-tasks-api/review/audit/ac-audit.md`.
- 2026-11-29 — Phase 5 review triage (engineer): F1 = SEC-S1 (verified, high — a chunked body over the limit crashes the process through oRPC `BodyLimitPlugin`) fixed with option (b): `RequestGuardMiddleware` before oRPC answers 411 `LENGTH_REQUIRED` to any request with `Transfer-Encoding`; the engineer files the upstream oRPC bug; in 0003 the BFF sends buffered bodies, never a stream. SEC-S2 option 2: the same guard answers 415 `UNSUPPORTED_MEDIA_TYPE` to a body-bearing request that is not `application/json` (closes cross-site form POSTs); `Host` allow-list and `Origin` / `Sec-Fetch-Site` checks → security audit notes for 0003. F2: code follows AC-BE-46 (digits after letters). SEC-S3 → audit notes. V1 and F7 fixed now; F3, F4, F5, F6 fixed. SEC-V1 closed. A second, short security review follows the fixes.
- 2026-11-29 — QA run 1 (verdict NO-GO) and its audit (engineer): fix S100 — the request guard lower-cases the `Content-Type` before oRPC (media types are case-insensitive; `APPLICATION/JSON` stored a member named "blob"); fix S103 — the contract refuses control characters (U+0000–U+001F, U+007F) in `search` with 400 (a NUL truncated the pattern and matched everything; contract first, then backend); S80 — option (a): tests of member name validation (empty, blank, 41 characters) are added (AC-BE-58 stays). S113 is a checklist mistake (`/tasks/../members` normalises to an existing route). S4 observations accepted as they are: trailing slash lists, an upper-case id is 404, a zero-width-only title is accepted. QA agents and the qa-run skill are updated from the audit; run 2 re-runs the failed, the weak (AC-BE-82 upgrade from a 0000-only database, restarts, literal commands) and the 16 missed checks.
- 2026-11-29 — QA run 2, S22 (engineer): option (a). A database from an earlier version can hold members whose names are equal ignoring case or apostrophe kind (the old unique index folded ASCII only: "Олена" and "олена", "Мар'яна" and "Мар’яна"). Migration 0002 cannot make them unique; startup stops with a clear error that identifies the conflicting members, exits with code 1 and leaves the database unchanged. No automatic rename or merge. AC-BE-82 gets this exception. The error names the members by id and their count, never by name (safe logging). Option (ii): the adapter recognises a unique-constraint failure during migration and, after the rollback, finds the conflicting groups with a separate query; no code tied to one migration, existing migrations stay unchanged.
- 2026-11-29 — QA run 2, Q-ADV-1 (engineer): accepted as is. Task titles, descriptions and member names are not checked for control characters inside the text (a tab or a NUL is stored); validation of that detail is overhead for this project. Known effect: `search` refuses control characters (AC-BE-75), so a record holding one cannot be found by its full text.
- 2026-11-29 — QA run 2, Q-ADV-2 (engineer): accepted as is, no change (overhead). A lone UTF-16 surrogate sent as a JSON escape (`\uD800`) is echoed in the create response but stored by SQLite as U+FFFD, so the later GET differs from that one response. Only a hand-made request can send it.
- 2026-11-29 — QA run 3 scope (engineer): after the S22 fix only the startup path changed (`DbAdapter.migrate`, the startup error log). Run 3 re-runs 12 api steps of the run 2 checklist (S10, S15, S17, S19–S24, S63, S64, S74); S4/S5 move to the gate; no adversarial steps and no smoke set — a one-time exception to the qa-run §7 smoke rule for a change isolated in the startup path. The other AC keep their run 2 results (run 2 merged after the api runner moves its invented step ids into notes).
- 2026-11-29 — QA run 3 verdict GO (12/12) and closing of the run 2 items (engineer): Q-ADV-3 (S116) — a search of only spaces is trimmed to no search and lists every row, as AC-BE-65/69 say; checklist mistake. Q-ADV-4 (S119) — `/tasks/../` normalises to `/` and answers the unknown-route 404; checklist mistake (same class as run 1 S113). AC-BE-03 (S4/S5) is proven by the gate (lint), not by functional QA. QA agents stop a server by the pid listening on its port (a signal to the npm / tsx wrapper left listeners running in run 3).
- 2026-11-28 — Step 2.1: the implementer ran `npx tsx` for a throwaway schema check — `npx` is forbidden for agents (downloads packages past `minimumReleaseAge` / `trustPolicy`); the permission prompt did not fire in bypass mode. Explicit "no `npx` / `pnpm dlx`" added to the implementer agent definitions; checks go through tests or typecheck.

## Open questions
> All open questions are answered (2026-11-28): Q-1…Q-13, Q-21, Q-22 — recommendations approved; Q-14…Q-20 — engineer's answers. Q-9 uses the bound-core page size: default 10, max 100.

- **Q-1** Maximum length of title and of description? Is description required, optional, or allowed to be empty?
  - Main-session recommendation (**not approved yet**): title ≤ 200; description optional, may be empty, ≤ 5000.
  - **APPROVED: as recommended.**
- **Q-2** Is a title of only spaces rejected like an empty one, and are leading/trailing spaces trimmed? (Recommendation: trim, then reject empty.)
  - Main-session recommendation (**not approved yet**): trim both ends, reject empty after trimming.
  - **APPROVED: as recommended.**
- **Q-3** Defaults on create when status / priority are not sent — `todo` and `medium`? Or are they required?
  - Main-session recommendation (**not approved yet**): `todo` and `medium`.
  - **APPROVED: as recommended.**
- **Q-4** Update semantics: partial (only sent fields change) or full replace? Can an update change the parent (move a task under another, make a subtask top-level)? An update with no fields — success with no change, or 400? (Recommendation: partial; parent not changeable in this task.)
  - Main-session recommendation (**not approved yet**): partial update; parent not changeable in this task; empty update → 400.
  - **APPROVED: as recommended.**
- **Q-5** Without the parent filter, does the list return all tasks including subtasks, or only top-level tasks? Does the status filter apply to subtasks too?
  - Main-session recommendation (**not approved yet**): top-level tasks only, each with a subtask count; subtasks via the parent filter; status filter applies to the current level.
  - **APPROVED: as recommended.**
- **Q-6** Unknown parent id — on create: 404 `NOT_FOUND` or 400 with a dedicated code? In the list filter: empty list or 404?
  - Main-session recommendation (**not approved yet**): on create 404 `NOT_FOUND`; in the list filter an empty list.
  - **APPROVED: as recommended.**
- **Q-7** Default sort and order when not sent (recommendation: creation date, newest first)? Tie-break for equal priority (recommendation: creation date, newest first), so pages stay stable.
  - Main-session recommendation (**not approved yet**): creation date, newest first; equal priority → creation date, newest first.
  - **APPROVED: as recommended.**
- **Q-8** If `API_HOST` is set to a non-local address (for example `0.0.0.0`), must startup refuse it, or is the local-only rule just the default value?
  - Main-session recommendation (**not approved yet**): default only, startup does not refuse other hosts (an explicit choice of whoever owns the environment).
  - **APPROVED: as recommended.**
- **Q-9** Default page size and maximum page size? Above the maximum: reject with 400 or cap silently?
  - Main-session recommendation (**not approved yet**): default 20, max 100, above max → 400 — superseded by the bound-core page size: default 10, max 100, above max → 400.
  - **APPROVED: as recommended.**
- **Q-10** Is formatting checked by `npm run lint` itself or by a separate root command (name)? AC-BE-03 depends on it.
  - Main-session recommendation (**not approved yet**): separate `npm run format:check`; `npm run lint` is ESLint only.
  - **APPROVED: as recommended.**
- **Q-11** Request body size limit?
  - Main-session recommendation (**not approved yet**): 100 KB.
  - **APPROVED: as recommended.**
- **Q-12** Rate limit: how many requests per what window, counted per client address? Does it apply to all routes the same way?
  - Main-session recommendation (**not approved yet**): 100 requests per minute per client address, all routes; a stricter AI limit comes in 0004.
  - **APPROVED: as recommended.**
- **Q-13** Stable code names for validation, parent-not-found, subtask-depth, too-large, malformed-body, rate-limited and unexpected errors — decided by the contract phase, or fixed now by the engineer?
  - Main-session recommendation (**not approved yet**): decided in the contract phase from oRPC's standard codes (`BAD_REQUEST`, `NOT_FOUND`, `TOO_MANY_REQUESTS`, …) plus own ones where needed (e.g. `SUBTASK_DEPTH`); the engineer approves them at the contract review.
  - **APPROVED: as recommended.**
- **Q-14** Member name: maximum length? Is a name of only spaces rejected, and are leading/trailing spaces trimmed (as Q-2 for titles)?
  - Main-session recommendation (**not approved yet**): ≤ 60 characters; trim both ends, reject empty after trimming (same as titles).
  - **APPROVED: ≤ 40 characters, trim both ends, reject empty after trimming.**
- **Q-15** Must member names be unique, and if so, ignoring letter case? What does creating a duplicate return? (An AC is added once decided.)
  - Main-session recommendation (**not approved yet**): unique ignoring letter case; a duplicate returns 409 `CONFLICT` — the onboarding picker would otherwise show two identical names.
  - **APPROVED: names are checked for uniqueness; on an exact match (ignoring case) or a close match (Levenshtein distance) the user is offered the existing profile to pick instead of creating a duplicate.**
- **Q-16** Can members be renamed or deleted in this task? If deletion is allowed: are their tasks unassigned, deleted, or is the deletion refused while they have tasks? (If neither, it is out of scope here and listed for a later task.)
  - Main-session recommendation (**not approved yet**): neither rename nor delete in this task; listed for a later task.
  - **APPROVED: rename and delete are out of scope for this task.**
- **Q-17** Unknown assignee on create/update: 404 `NOT_FOUND` or 400 with a dedicated code? Unknown member in the list filter: empty list or error?
  - Main-session recommendation (**not approved yet**): same as Q-6: unknown assignee on create/update → 404 `NOT_FOUND`; unknown member in the list filter → empty list.
  - **APPROVED: as recommended.**
- **Q-18** Can the list be filtered to unassigned tasks only?
  - Main-session recommendation (**not approved yet**): yes — a filter value for "unassigned".
  - **APPROVED: yes.**
- **Q-19** Member list order (by name, by creation date) and whether it is paginated or returns all members.
  - Main-session recommendation (**not approved yet**): by name A→Z, all members, no pagination (a team is small).
  - **APPROVED: paginated too; pagination is built from shared schemas reused by every paginated list (tasks, members).**
- **Q-20** May a subtask have its own assignee, different from its parent's? Does the assignee filter return subtasks too (ties to Q-5)?
  - Main-session recommendation (**not approved yet**): a subtask may have its own assignee; with the assignee filter the list returns that member's tasks of any level (each with its parent id), because "my tasks" is about the person — an exception to the top-level-only default of Q-5.
  - **APPROVED: as recommended.**
- **Q-21** Close-match threshold for member names: up to what edit distance does a name count as close to an existing one (for example 1, 2, or relative to name length)? Compared ignoring letter case and surrounding spaces? AC-BE-60 and AC-BE-61 depend on it.
  - Main-session recommendation (**not approved yet**): distance ≤ 2, compared ignoring case and surrounding spaces.
  - **APPROVED: as recommended.**
- **Q-22** Which fields does search cover (AC-BE-65)?
  - Main-session recommendation (**not approved yet**): tasks — title and description; members — name; case-insensitive substring match.
  - **APPROVED: as recommended.**
- **Q-23** (new, open) An update that sends a different parent (Q-4: parent not changeable): is it refused with 400 and the validation code, or is the parent field silently ignored like an unknown field? AC-BE-68 holds either way; the choice changes what the client sees.
  - **APPROVED: refused with 400 and the validation code (an immutable known field is rejected explicitly, unlike unknown fields).**
- **Q-24** (new, open) Does the "unassigned" filter return tasks of any level like the member filter (Q-20), or only top-level tasks like the default list (Q-5)? Analyst's reading: any level, since "unassigned" is a value of the assignee filter. AC-BE-62 depends on it.
  - **APPROVED: any level, like the member filter.**

## Result
- Delivered: AC-BE-01 … AC-BE-88 in PR #2 (merged 2026-11-29): shared lint and TypeScript configs,
  the tasks and members contract, the API with SQLite persistence, HTTP hardening, QA fixes.
- QA: run 1 NO-GO — media type letter case stored a member named "blob" (S100), a NUL in search
  matched everything (S103), no tests of member name validation (S80); all fixed. Run 2 (126 steps,
  api and adversarial, plus a parallel run by the engineer with another agent): an older database
  with members equal ignoring case blocked the upgrade (S22); fixed as decided (startup stops,
  members named by id). Run 3, the retest of the startup path: GO, 12/12.
- Not verified yet (the engineer, later): AC-BE-04 (fresh clone, `npm install` twice, typecheck)
  and the startup-failure output with the real `.env` (S129).
- Known limitations: search is a full scan sized for a team-scale dataset; control characters and
  lone surrogates in text are stored as sent (Q-ADV-1, Q-ADV-2); conflicting old members are fixed
  by hand; streamed bodies are refused with 411 because of an upstream oRPC body-limit crash.
- Carried over: 0003 — rate limit behind the BFF, a lint ban of `@packages/contract/server` in web,
  the `./client` entry point, buffered JSON bodies from the BFF, Host/Origin checks; 0006 — a
  multi-status filter.
