# UI redesign in a macOS style, then a task board
Flow: Full

## Goal
The web app looks and feels like a calm macOS app instead of plain HTML controls: a sidebar for navigation, clear typography and colour that shows a task's status and priority at a glance. On top of the new look, the team gets a board of tasks by status where a task's status, priority and assignee change in place, and the task details open beside the board.

## Why
The tracker from 0003 works but looks like bare native controls, which makes it hard to read and to demo. A consistent visual language first makes the later features (the board now, the AI features after it) cheaper to build: new screens reuse the same parts instead of each inventing its own look.

## Scope
- Phase-wise: first the redesign of every existing screen with behaviour unchanged, then the board on the new UI (engineer, 2026-11-30).
- Visual language from the style reference (`.work/0004-ui-redesign/reference.png`, Figma "Todoist for macOS app concept"): system font, the reference's type scale and accent colours, a light sidebar, rounded cards and rows with thin borders, quiet greys, toolbar-like controls; light and dark from the system setting.
- App layout: a sidebar with navigation (all tasks, my tasks, unassigned, members) and the current member with a way to change it; a page header with the title and the page's controls.
- Redesign of the existing screens and states: task list with its filters, sort, search and pages; the task with its subtasks (in a modal dialog, see the board line); members; "who are you"; create, edit and delete dialogs; loading, empty, error and not-found states.
- Subtask progress: a task in the list and on the board shows how many of its subtasks are done out of all (e.g. 2/3); the API returns the done count with the task (contract and API change, before the board).
- Task board: columns by status, a card per task (title, a line of the description, priority, assignee, subtask count), an "add task" in each column; a List / Board switch; status, priority and assignee changed from a menu on the card; a task opens in a modal dialog over the list or the board, its id kept in the address so a shared link opens it (no side panel, no separate task page; the old `/tasks/<id>` address is removed). A creation-date period (7 / 30 / 90 days / all) limits both views.

## Out of scope
- Copying the reference: projects, folders, dates and "today / upcoming", labels, comments, a calendar view, custom sections.
- Drag and drop on the board (engineer, 2026-11-30).
- New task fields or API behaviour beyond the done-of-total subtask count and the created-from-date filter.
- The AI features.

## Acceptance criteria
"0003 AC-FE-NN" names an acceptance criterion of task 0003 (`tasks/0003-tracker-ui.md`); IDs without a task number belong to this task. "Subtask progress" is the number of a task's subtasks with status `done` out of all its subtasks, written like "2/3". "The period" is the list option that limits tasks by their creation date: the last 7, 30 or 90 days, or all. "The task modal" is the dialog in which a task or a subtask opens over the list or the board; it replaces the task page of 0003. The look is checked in the browser on the rendered page (including its computed styles); "readable" means text contrast of at least 4.5:1 for body text and 3:1 for large text, control borders and accent marks against their background (WCAG AA). Rules that 0003 AC-FE-40 … AC-FE-46 set for every screen (loading, error with retry, text as text, keyboard and labels, dark mode, one API request per page) apply to every new or redesigned screen of this task, the task modal included.

### Backend

- **AC-BE-01** — A task in the list carries its subtask progress
  Given a top-level task with three subtasks, two of them `done`, and a top-level task without subtasks,
  When a client lists the tasks,
  Then the first task carries 2 done out of 3 subtasks, the second 0 done out of 0; the count of all subtasks is the same number as today's subtask count.

- **AC-BE-02** — A single task carries its subtask progress
  Given the same two tasks,
  When a client reads each of them on its own,
  Then they carry the same done and total counts as in the list.

- **AC-BE-03** — The progress does not depend on the list options
  Given a task with subtasks in all three statuses, one of them assigned to member A,
  When a client lists the tasks filtered by a status, by member A and by a search that matches only the parent,
  Then wherever the parent appears it carries the counts of all its subtasks, not only of those matching the filter; a subtask listed under the member filter carries 0 done out of 0.

- **AC-BE-04** — The progress follows a subtask's status
  Given a task with 1 done out of 3 subtasks,
  When a client changes another subtask to `done`, then changes a done subtask back to `in-progress`, reading the task and the list after each change,
  Then both show 2/3 after the first change and 1/3 after the second.

- **AC-BE-05** — The progress follows a deleted or added subtask
  Given a task with 2 done out of 3 subtasks,
  When a client deletes a done subtask, then adds a new subtask, reading the task and the list after each change,
  Then both show 1/2 after the delete and 1/3 after the add.

- **AC-BE-06** — The progress costs no extra request
  Given a page of 10 tasks, each with subtasks,
  When a client lists that page and reads one task,
  Then each answer already holds the counts; the client needs no further request to learn any task's progress.

- **AC-BE-07** — The list offers tasks created from a date
  Given tasks created 2, 10 and 40 days ago,
  When a client lists the tasks created from 30 days ago, and separately without that option,
  Then the first answer holds only the tasks created 2 and 10 days ago and its page information (total, number of pages) counts only those; the second holds all three, as today.

- **AC-BE-08** — A task created exactly at the date is included
  Given a task created at a known moment,
  When a client lists the tasks created from that exact moment, and separately from one second after it,
  Then the first answer holds the task and the second does not.

- **AC-BE-09** — An invalid date is refused
  Given the task list,
  When a client asks for the tasks created from a value that is not a date (for example "yesterday" or "2026-13-45"), and separately from a date in the future,
  Then the invalid value is refused with an error that names the option, the same way the API refuses other invalid list options, and nothing is listed; the future date is valid and gives an empty list.

- **AC-BE-10** — The date combines with every other list option
  Given tasks and subtasks of different statuses, assignees and titles, created before and after the date,
  When a client lists with the date together with a status, a member, "no assignee", a search, each sort and page 2,
  Then each answer holds only the items matching all options at once, in the chosen order and page; a subtask listed under an assignee option is kept or left out by its own creation date.

- **AC-BE-11** — The progress does not depend on the date
  Given a task with subtasks, created inside the date,
  When a client lists the tasks with the date and without it,
  Then the task carries the same done and total counts in both answers, counted over all its subtasks.

- **AC-BE-12** — Contract and API module docs are true
  Given the finished Phase 0,
  When the reviewer reads the contract and API module docs,
  Then they describe the done count carried with a task in the list and in a single task, and the "created from a date" list option with its validation; each statement matches the running behaviour.

### Frontend

**Look and layout (every screen)**
- **AC-FE-01** — System font and the type scale
  Given any screen,
  When the reviewer inspects its text,
  Then the text uses the operating system's own interface font (SF Pro on macOS), and the sizes come from the reference's scale only: page title 26/32 bold, section and column headings 15/20 semibold, body 13/16, secondary text 12/15, small labels 11/14 semibold (size / line height in pixels).

- **AC-FE-02** — Status and priority are shown by colour and by word
  Given tasks in every status and every priority,
  When the user looks at them anywhere they appear (list, task modal, subtasks, board),
  Then each has its accent colour and always its word next to it: status To do a quiet grey, In progress Blue, Done Green; priority low Mint, medium Orange, high Red (reference palette); with colours turned off (greyscale) every status and priority can still be told apart.

- **AC-FE-03** — Light and dark are both readable
  Given the system set to light, and then to dark,
  When the user opens every screen, dialog and state of this task,
  Then the app follows the system scheme (0003 AC-FE-44) and every text, hint, control border and accent mark meets the readable contrast above in both schemes.

- **AC-FE-04** — Sidebar navigation
  Given the user has said who they are,
  When they open any screen,
  Then a sidebar shows "All tasks", "My tasks", "Unassigned" and "Members"; each task item opens the tasks with that assignee option in the current view (List or Board; the Board when coming from the member list) and every other list option (status, search, sort, period, page) back to its default; "Members" opens the member list; and the item of the current view is marked by more than colour (for example a background plus being announced as current to a screen reader). A member picked by name in the list's assignee filter marks no sidebar item.

- **AC-FE-05** — Current member in the sidebar
  Given the user is member A,
  When they look at the sidebar and choose "change" there,
  Then the sidebar shows A's name; changing works as 0003 AC-FE-14 and the sidebar shows the new name.

- **AC-FE-06** — Page header
  Given the tasks (List and Board) and the member list,
  When the user opens each,
  Then a header at the top of the content shows the page title in the page-title size and that page's controls: on the tasks the List / Board switch, the filters (the status filter in List only, AC-FE-36), sort, search, the period and "new task"; on the member list its search and "add member".

- **AC-FE-07** — Narrow windows
  Given the browser window narrower than about 768 px, down to a phone width (for example 375 px),
  When the user opens every screen, the task modal included,
  Then the sidebar is hidden behind a button with a name that opens it, and from there every sidebar item stays reachable; at about 768 px and wider the sidebar is always visible; at every width nothing is cut off or overlaps and every control stays reachable.

- **AC-FE-08** — "Who are you" in the new look
  Given a browser that has not chosen a member,
  When the user opens the app,
  Then the question is shown in the new look, without the sidebar's navigation, and behaves as 0003 AC-FE-12, AC-FE-15, AC-FE-17 … AC-FE-19.

- **AC-FE-09** — Nothing out of scope from the reference
  Given every screen,
  When the reviewer looks for projects, folders, dates or "today / upcoming", labels, comments, a calendar view or custom sections,
  Then none of them appears, also not as a disabled or placeholder control.

**Views and the period**
- **AC-FE-10** — List / Board switch, kept in the address
  Given tasks, and an address without a view,
  When the user opens the app, switches to List and back to Board, uses back and forward, reloads, and opens the copied address in another browser,
  Then the app opens on the Board; the header shows the switch with both choices named in words and the current one marked by more than colour; the List view is kept in the address and the default Board leaves the address without a view, so reload, back / forward and the copied address restore the view; both views show the same tasks for the same options; an unknown view in the address opens the Board silently (as 0003 AC-FE-28). This changes 0003, where the app opened on the list.

- **AC-FE-11** — The period control
  Given tasks created 2, 10, 40 and 100 days ago,
  When the user opens the tasks and chooses each period in the header, in List and on the Board,
  Then the control names its choices in words (last 7 days, last 30 days, last 90 days, all) and shows the current one; by default the last 30 days are shown (the tasks of 2 and 10 days ago); 7 days shows only the task of 2 days ago, 90 days adds the one of 40 days ago, "all" shows all four; the list's pages and the board's columns and counts follow.

- **AC-FE-12** — The period in the address
  Given the user on page 3 of the list with a period other than 30 days chosen,
  When they change the period, reload, press back and forward, open the copied address in another browser, switch between List and Board, and separately open an address with an unknown period,
  Then changing the period starts the list at page 1 (as 0003 AC-FE-26); the period is restored each time and shown in the control, and kept when switching the view; the default 30 days leaves the address without a period; an unknown period opens with 30 days silently (as 0003 AC-FE-28).

- **AC-FE-13** — No tasks in the period
  Given tasks that were all created more than 30 days ago,
  When the user opens the list and the board with the default period,
  Then the empty state says so and offers a way forward as decided in Q-12.

**Task list**
- **AC-FE-14** — Task list rows
  Given top-level tasks, some with subtasks and assignees,
  When the user opens the task list,
  Then each task is a row with thin borders and rounded corners showing the title, status and priority (AC-FE-02), the assignee's name or "unassigned", the creation date and, only for a task with subtasks, the subtask progress. This changes 0003 AC-FE-20: the subtask count is shown only when a task has subtasks; everything else of 0003 AC-FE-20 is still there.

- **AC-FE-15** — Subtask progress in the list
  Given a task with 2 done out of 3 subtasks and a task without subtasks,
  When the user opens the list,
  Then the first shows "2/3", read by a screen reader as "2 of 3 subtasks done"; the second shows no progress at all — no "0/0", no text and nothing read by a screen reader.

- **AC-FE-16** — The progress in the list follows changes
  Given a task showing "2/3",
  When the user opens it in the task modal, marks the third subtask `done`, then deletes a done subtask,
  Then the row behind the modal shows "3/3" and then "2/2", without a page reload.

**Task modal**
- **AC-FE-17** — A task opens in a modal from both views
  Given a top-level task with subtasks, in the List and on the Board,
  When the user opens it from its row and from its card,
  Then the task opens in a modal dialog over the view, which stays as it was behind it; the modal shows the title as its heading, the fields of 0003 AC-FE-32 in the new look (description as written with line breaks kept, status, priority, assignee's name, creation and update dates), its edit and delete actions, a close button, and the subtask section with the progress ("2/3") and each subtask as a row with its status, priority and assignee; focus moves into the modal and stays inside it (0003 AC-FE-43). There is no separate page for a task.

- **AC-FE-18** — The modal's address and a shared link
  Given a task open in the modal over the List with a status, a search and the last 7 days chosen,
  When the user reloads, opens the copied address in another browser, and separately opens an address that holds only the task's id,
  Then the address holds the task's id while the modal is open; reload and the copied address open the same task in the modal over the List with the same options; the address with only the task's id opens it in the modal over the Board with the default options; the modal opens also when the task is not among those the view shows (for example created before the period).

- **AC-FE-19** — Closing the modal
  Given a task opened in the modal from a row, and separately from a card,
  When the user closes it with Escape, separately with the close button, and separately with the browser's back button,
  Then the modal closes, the task's id leaves the address, the view and its options stay as they were, and focus returns to the row or card it was opened from. A modal opened from an address (not from a row or card) behaves on closing as decided in Q-11.

- **AC-FE-20** — Edit and delete in the modal
  Given a task with an assignee and two subtasks, open in the modal,
  When the user changes its title, status and priority and removes the assignee, then chooses delete, first cancels, then confirms,
  Then the edit behaves as 0003 AC-FE-34 and AC-FE-36 and the new values show in the modal and on the row or card behind it without a reload; the confirmation says the two subtasks will be deleted too; cancelling keeps the task (0003 AC-FE-35); after confirming, the modal closes, the task's id leaves the address, the task is gone from the view without a reload, and the same address opened again shows "not found" (AC-FE-22).

- **AC-FE-21** — Subtasks in the modal
  Given a top-level task open in the modal,
  When the user adds two subtasks, opens one of them from the subtask list, edits it, then opens its parent from it,
  Then both subtasks appear in the subtask list with their status, priority and assignee and the progress updates (0003 AC-FE-38); the subtask opens in the modal with its own id in the address, names its parent and offers to open it, offers no way to add a subtask under it, and its edit and delete work as for a task, updating the parent's subtask list and progress (0003 AC-FE-39); the parent then opens in the modal with its id in the address. A subtask shown as a row or card under an assignee option opens in the modal too. Back between a subtask and its parent behaves as decided in Q-11.

- **AC-FE-22** — "Not found" in the modal
  Given an address with the id of a deleted task, and separately one with a malformed task id,
  When the user opens it,
  Then the view opens with the modal saying the task was not found and offering to close it; closing it removes the id from the address and leaves the view usable (replaces 0003 AC-FE-33).

- **AC-FE-23** — The old task address is gone
  Given the task address of 0003 (`/tasks/<id>`) of an existing task,
  When the user opens it,
  Then the app answers "not found" (HTTP 404) and shows no task page and no task; there is no redirect.

**Other screens**
- **AC-FE-24** — Member list in the new look
  Given more than 10 members,
  When the user opens the member list,
  Then the members are rows in the new look and the list behaves as 0003 AC-FE-16 … AC-FE-19.

- **AC-FE-25** — Dialogs in the new look
  Given the create, edit, delete and change-member dialogs,
  When the user opens each,
  Then it is a rounded panel in the new look with its fields and hints readable in both schemes; the delete confirmation names the action in words ("Delete") on its confirming button, not by colour alone; the dialogs behave as 0003 AC-FE-30 … AC-FE-37 and AC-FE-43; an edit or delete dialog opened from the task modal returns focus into the modal when cancelled.

- **AC-FE-26** — States in the new look
  Given a slow API, the API stopped, an empty team list, no tasks, filters that match nothing, and the address of a deleted task,
  When the user opens the affected screens and the task modal,
  Then the loading, error with retry, empty and "not found" states are shown in the new look inside the app layout (sidebar present once the member is known) and behave as 0003 AC-FE-29, AC-FE-40, AC-FE-41 and AC-FE-22; in the task modal they are shown inside the modal.

- **AC-FE-27** — Behaviour of 0003 is unchanged, except where this task changes it
  Given the redesigned app,
  When the reviewer re-runs 0003 AC-FE-01 … AC-FE-46 (AC-FE-08 as a check that the pinned version is still in place) in the List view with the period "all",
  Then every one of them still passes, read with these changes: 0003 AC-FE-20 as changed by AC-FE-14; 0003 AC-FE-32, AC-FE-33, AC-FE-35, AC-FE-38 and AC-FE-39 checked in the task modal instead of the task page (AC-FE-17 … AC-FE-22); 0003 AC-FE-27 with the view and the period also kept in the address (AC-FE-10, AC-FE-12); the app opening on the Board (AC-FE-10). One page of the list still costs one API request for the tasks (0003 AC-FE-46), with the progress included.

**Board**
- **AC-FE-28** — Columns by status with counts
  Given tasks in all three statuses,
  When the user opens the board,
  Then it shows three columns in the order To do, In progress, Done, each with its status's word, accent and the number of tasks of that status matching the current options and period (the full number, also when the column shows fewer, AC-FE-37).

- **AC-FE-29** — Card content
  Given tasks with and without a description, assignee and subtasks,
  When the user looks at their cards,
  Then each card shows the title, the first line of the description (cut with an ellipsis when longer, nothing when empty), the priority (AC-FE-02), the assignee's name or "unassigned" and, only for a task with subtasks, the subtask progress (AC-FE-15); a subtask shown under an assignee option names its parent.

- **AC-FE-30** — Add a task from a column
  Given the board,
  When the user chooses "add task" in the In progress column and creates a task with only a title,
  Then the create dialog opens with status In progress preset (the user can still change it), and the new task appears in that column without a reload; a task hidden by the current options shows the notice of 0003 with a link that opens it in the task modal.

- **AC-FE-31** — Change status from the card
  Given a To do card,
  When the user opens the card's menu and chooses In progress,
  Then the card moves to the In progress column and both column counts change, without a reload; the task modal and the list show the new status.

- **AC-FE-32** — Change priority from the card
  Given a card with priority medium,
  When the user chooses high in the card's menu,
  Then the card shows high without a reload, and a priority sort of the column (AC-FE-36) places it accordingly.

- **AC-FE-33** — Change assignee from the card
  Given a card assigned to member A, and more than 10 members,
  When the user chooses to change the assignee in the card's menu,
  Then they can pick "no assignee" or find any member by typing part of the name (as 0003 AC-FE-37); the card shows the new name; under "my tasks" a task assigned away from the user leaves the board and its column count drops.

- **AC-FE-34** — A failed change from the card
  Given a card whose task was deleted meanwhile, and separately the API stopped,
  When the user changes its status, priority or assignee from the menu,
  Then the app says what went wrong, the card keeps showing the old value and is not shown as saved; after the API is back the same change succeeds.

- **AC-FE-35** — The card's menu with the keyboard
  Given the board,
  When the user works with the keyboard only and a screen reader,
  Then every card, its menu and "add task" of every column are reachable; the menu button's name names the task; the menu opens with Enter or Space, its choices are moved through with the arrow keys, Escape closes it, and focus returns to the menu button.

- **AC-FE-36** — Options apply to the board; no status option there
  Given the board and tasks of different assignees, priorities, titles and creation dates,
  When the user chooses an assignee option, a search, a sort and a period, and separately opens a board address that holds a status,
  Then every column shows only the matching tasks in the chosen order and the counts follow; the options stay in the address as in 0003 AC-FE-27; the Board offers no status option — the status filter is not shown there and a status in the address hides no column.

- **AC-FE-37** — "Show more" in a column
  Given more tasks of one status, within the options and the period, than the column received,
  When the user opens the board and chooses "show more" at the end of that column until it is gone,
  Then the column heading shows the full number from the start; each "show more" adds the next tasks below the shown ones in the same order, without a reload and without changing the other columns; when all are shown "show more" is gone; "show more" is reachable with the keyboard and its name names the column.

- **AC-FE-38** — Empty board and empty columns
  Given no tasks at all, then options that match nothing, then tasks only in To do,
  When the user opens the board,
  Then the first says there are no tasks yet and offers to create one; the second says nothing matches and offers to clear the options; in the third the other columns show a quiet "no tasks" line and keep their "add task".

- **AC-FE-39** — Board states
  Given a slow API, the API stopped and the user over the rate limit,
  When the user opens the board,
  Then the loading and error-with-retry states of 0003 AC-FE-40, AC-FE-41 apply to the board; text on cards is shown literally (0003 AC-FE-42).

- **AC-FE-40** — The board's request count does not grow with tasks
  Given a board showing 30 tasks over the three columns, assigned to different members, some of them subtasks,
  When the user opens the board, then chooses "show more" in one column,
  Then the API's request log shows at most one request for the tasks per column on opening and one more for that column per "show more", and no extra request per card, assignee or parent.

- **AC-FE-41** — No drag and drop
  Given the board,
  When the user tries to drag a card to another column,
  Then nothing moves and nothing is saved; the card's menu is the only way to change the status on the board.

- **AC-FE-42** — Web module doc and checks
  Given the finished task,
  When the reviewer reads the web app's module doc and runs `npm run lint`, `npm run typecheck` and `npm run test`,
  Then the doc describes the layout, the board, the task modal and its address, and how the view and the period live in the address, each statement matching the running behaviour; all three commands pass and the tests cover the new pure logic (for example reading the view and the period from the address, and "show more").

## Phases
Each phase is reviewed and committed on its own; each step ends at a checkpoint the engineer can observe. The rules of 0003 AC-FE-40 … AC-FE-46 apply to every screen from the phase that redesigns or adds it. Step 2.1 needs Q-12 for AC-FE-13; Step 2.2 needs Q-11 for the parts of AC-FE-19 and AC-FE-21 that depend on it. Until Phase 3 adds the Board, the List is the only view and the task modal opens over it.

### Phase 0 — Contract and API: subtask progress and the creation date (reviewed by both code reviewers)
Goal: a task in the list and a single task carry the done count next to the subtask count, and the list can be limited to tasks created from a date.
- Step 0.1 — The contract describes the done count with a task and the "created from a date" list option with its validation. Delivers: part of AC-BE-01, AC-BE-02, AC-BE-09.
- Step 0.2 — The API returns the done count, counted over all direct subtasks and current after every subtask change. Delivers: AC-BE-01 … AC-BE-06.
- Step 0.3 — The API lists tasks created from a date, combined with every other option. Delivers: AC-BE-07 … AC-BE-11.
- Step 0.4 — Contract and API module docs. Delivers: AC-BE-12.
Checkpoint: typecheck; a list and a single task before and after a subtask's status change, delete and add; a list with each filter; a list from a date, at its exact boundary, with an invalid and a future date, and combined with each option.

### Phase 1 — Look and layout
Goal: the new visual language and the app layout exist and every existing screen sits inside it, behaviour unchanged.
- Step 1.1 — Font, type scale, palette with status and priority accents, light and dark. Delivers: AC-FE-01, AC-FE-02 (list), AC-FE-03 (for the layout).
- Step 1.2 — Sidebar with navigation and the current member, page header, narrow windows, "who are you". Delivers: AC-FE-04 (keeping the view: Phase 3), AC-FE-05 … AC-FE-09.
Checkpoint: every screen in light and dark; contrast checked; keyboard pass through the sidebar; first open without a member; the sidebar below and above about 768 px and at a phone width.

### Phase 2 — Redesigned screens, the period and the task modal
Goal: every existing screen, dialog and state in the new look; the list shows subtask progress and the period; a task opens in a modal instead of a page.
- Step 2.1 — Task list rows, subtask progress, the period control and its address. Delivers: AC-FE-11 … AC-FE-16 (List).
- Step 2.2 — The task modal: content, address, closing, edit and delete, subtasks, "not found", the old task address gone. Delivers: AC-FE-17 … AC-FE-23 (from a row), AC-FE-02 (task modal).
- Step 2.3 — Member list, dialogs and states; regression of 0003. Delivers: AC-FE-24 … AC-FE-27, AC-FE-03 (all screens).
Checkpoint: 0003's checks re-run as AC-FE-27 says; a task's progress before and after a subtask change; each period, reloaded and shared; the modal opened, edited, deleted from, closed with Escape, the close button and back, and its address in another browser; the old task address; the API request log while paging; the API stopped; a deleted and a malformed task id.

### Phase 3 — Board: view, columns, cards
Goal: the team sees the tasks as a board by status, the default view, with the list's options and the period, and adds tasks per column.
- Step 3.1 — List / Board switch in the address, columns with counts, cards, "show more", options on the board, empty and loading states, the task modal from a card. Delivers: AC-FE-10, AC-FE-28, AC-FE-29, AC-FE-36 … AC-FE-40, AC-FE-02 (board), AC-FE-04 (keeping the view), AC-FE-11 … AC-FE-13 (Board), AC-FE-17 … AC-FE-19 (from a card, the Board as default).
- Step 3.2 — "Add task" per column. Delivers: AC-FE-30.
Checkpoint: the view in the address, reloaded and shared; each option, the period and the search on the board; a column with "show more" until all are shown; no tasks and nothing matching; a card opened in the modal and closed; the API request log.

### Phase 4 — Board: changes in place
Goal: status, priority and assignee change from a card.
- Step 4.1 — The card's menu: status, priority, assignee, failures, keyboard, no drag and drop. Delivers: AC-FE-31 … AC-FE-35, AC-FE-41.
- Step 4.2 — Web module doc and checks. Delivers: AC-FE-42.
Checkpoint: each change from the menu with the API up, stopped and the task deleted; keyboard-only pass; `npm run lint`, `typecheck`, `test`.

## Decisions
- 2026-11-30 — Intake (engineer): one task, separate phases — redesign of the existing screens first, the board after it; the reference is a style reference, not a layout to copy; UX like Jira but simpler, look like macOS; no drag and drop.
- 2026-11-30 — Flow Full (engineer). Subtask progress is shown as done of total (e.g. 2/3); the API returns the done count with the task — a contract and API change ahead of the board.
- 2026-11-30 — Open questions (engineer): Q-1 the view is kept in the address, the board is the default view. Q-3 status colours To do grey / In progress Blue / Done Green, priority low Mint / medium Orange / high Red. Q-4 a sidebar item resets the other list options and keeps the current view. Q-5 the sidebar collapses below about 768 px. Q-6 a task without subtasks shows no progress (changes 0003 AC-FE-20). Q-8 no status option on the board. Q-7 + Q-9 — no side panel and no separate task page: a task opens in a modal dialog over the list or the board, from both views; the task's id is kept in the address so a shared link opens the same task in the modal. Q-2 — tasks are limited by a creation-date period, not by a number of cards: preset periods 7 / 30 / 90 days / all, 30 days by default, kept in the address; a list option for both List and Board (the API filters tasks created from a date — a contract and API change in Phase 0); a column with more tasks than it received offers "show more", and its heading count is the full number.
- 2026-11-30 — Q-10 (engineer): the old `/tasks/<id>` address of 0003 is removed (404), no redirect — the simpler flow was chosen; links to a task use the new in-app address only.
- 2026-11-30 — Q-11, Q-12 and the AC (engineer): Q-11 — closing a task modal opened from an address moves focus to the view's page heading; browser back follows the address history (from a subtask opened in its parent's modal back shows the parent), Escape and the close button close the modal entirely. Q-12 — when tasks exist only outside the period, the empty state says no tasks were created in this period and offers "show all" (period "all"); "clear the options" keeps meaning back to defaults. AC and phases approved.
- 2026-11-30 — Phase 0 (engineer): no reviewer agents — a small change (about 40 lines without tests), reviewed by the main session; the text comparison of dates is covered by boundary tests.
- 2026-11-30 — Phase 1 result (engineer): the tokens and the shell are in, but the app does not yet look like the reference — the brief described structure, not appearance. Before Phase 2 the main session writes a visual spec per screen from the reference and Figma (sizes, states, composition, crops of the reference), the engineer approves it, and Phase 2 also reworks the Phase 1 shell to it ("Add task", header toolbar, filters as a toolbar, sidebar). The frontend code review runs after that rework, once. Sheet: generated by the shadcn CLI (engineer), not hand-written; the npm `cn` package the CLI adds is removed again.
- 2026-11-30 — Visual spec approved (engineer; `.work/0004-ui-redesign/design/visual-spec.md`): no "New task" button in the list's page head — tasks are created from the sidebar's "Add task" and the "+ Add task" row at the end of the list or a column (supersedes that part of AC-FE-06); the list options move into a "View options" pull-down with removable chips for the active ones under the title; a done task is shown in a secondary text colour, not struck through; the list stays flat with pages (not grouped by status).
- 2026-11-30 — Phase 2 part A seen (engineer): close enough; full fidelity to the reference is not required. At the end of the task the style is written down as a harness rule for agents (so new screens follow it without the reference), and the reference files are removed from `.work/`. Part B runs right away.
- 2026-11-30 — Phases 1–2 review triage (engineer): F1 — a task modal opened from a row of a subtask does not request subtasks (a subtask has none); a shared link, where the level is unknown, keeps the two parallel requests. F2 — the import cycle inside the task entity is broken, and import cycles become a mandatory check of the frontend code reviewer. F3 (tests of the modal navigation and of the prefetch key parity), F4 (a double close leaves the page), F5 (the 404 page has an h1), F6 (stable sidebar callback) fixed. Avatars: two initials when the name has two or more words, one initial for a one-word name, everywhere.
- 2026-11-30 — Lint and code style (engineer): `@stylistic/jsx-one-expression-per-line` is off (no value; it split text after an element). Frontend code style, rolled out after the Phases 1–2 commit: components, hooks and helpers are arrow functions (`const x = () => {}`) unless a function declaration is really needed; props are typed with `type`, not `interface`; a component body is split by blank lines into blocks — data (queries / mutations and what follows from them), local state / refs / ids, derived values, handlers (steps inside a handler separated too), then the JSX return (no blank lines inside JSX); the engineer's `member-create-form.tsx` is the reference.
- 2026-11-30 — Writes under a production build (engineer): Server Action writes reached the API with a chunked body under `next start` and got 411 (the API refuses chunked bodies since 0002); a 0003 defect, not seen in `next dev`. Fixed in this branch in the contract client (the body is sent buffered, with a length); the API's refusal stays. The `minimumReleaseAgeExclude` list is removed (typescript-eslint 8.73.0 passed the age).
- 2026-11-30 — Phases 3–4 review triage (engineer): fixed — F1 (after a card moves column or leaves the board, focus goes to its menu button in the new column, else to the column heading), F2 (the pending / gone / retry rules of the editable card move to `model/` with tests), F3 ("Show more" reads its visible text, no fixed `aria-label`), F5 (a failure notice hides when the task's data changes), F6 (no nested ternary). Accepted — F4: a card edit refetches every loaded column page (`taskKeys.all`); correct and cheap at team scale.
- 2026-11-30 — QA run 1 (engineer): NO-GO on S15, S36, S65, S68 — fixed in one round: S36 the delete confirmation closes when the modal moves to another task (it offered to delete the parent); S68 a write blocks its form from the first press (double create / save / delete); S65 long unbroken text wraps in the modal; S15 red text and the selected sidebar icon reach contrast in dark mode, the avatar gets its 11/14 line height. S28 is a PASS: the approved visual spec (no outer box, a separator) overrides AC-FE-14's "thin borders and rounded corners". S59: "Show more" names its column in its visible text. Accepted: a task deleted in another tab stays in an open modal until a reload (single user, no live sync); an empty database at the default period shows the period empty state (Q-12).
- 2026-11-30 — Task modal actions (engineer): Edit and Delete move into a "⋯" menu on the right of the title row, next to the close button (Delete in red after a separator) — the same pattern as the board card; the dialogs they open stay as they are. Follow-up: the "⋯" sits next to the close button in the modal's top bar (the dialog's own close is turned off and rebuilt from `DialogClose`), the title on its own line.
- 2026-11-30 — QA retest (engineer): no QA run 2; the engineer checks the fixes (S15, S36, S59, S65, S68) and the modal menu by hand; the implementers' browser proofs are in `.work/0004-ui-redesign/qa/fixes-run-1/`. Found by hand and fixed: a long unbroken word widened the create / edit dialog; a long description grew the dialog past the window (the textarea is capped at 256 px, every dialog at the window height, scrolling inside). The engineer found no other defect.
- 2026-11-30 — Moving a task under another task (and choosing what happens to subtasks on delete) stays out of 0004 and is taken up after every feature of the assignment is done (engineer).

## Open questions
None — Q-1 … Q-12 are answered in Decisions (2026-11-30).

## Result
- Delivered: AC-BE-01 … AC-BE-12, AC-FE-01 … AC-FE-42 in PR #5 (with the engineer's changes recorded in Decisions), the frontend code-style rollout, the 411 fix for 0003, seed dates that end at the moment of the run.
- QA: run 1, 63 steps — NO-GO on S15, S36, S65, S68, all fixed; S28 passed by the engineer's ruling; no run 2 — the fixes, the modal menu and two dialog defects found by hand were checked by the engineer.
- Known limitations: a card edit refetches every loaded column page; a task deleted elsewhere stays in an open modal until a reload; an empty database at the default period shows the period's empty state; the built-in close of a tall dialog scrolls with its content.
- Carried over: moving tasks between parents; a harness rule for the visual style (the reference files in `.work/` to be removed).
