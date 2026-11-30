# Blocked status and task estimates
Flow: Full

## Goal
A team member can mark a task as blocked — still relevant, but waiting on something — and can give a task an estimate of the work in the Jira way (`1d 4h`). Both show on the board and in the task, and both become signals for the daily prioritization agent later.

## Why
Today a stuck task looks the same as one nobody started, so the board hides what is waiting on someone. Without an estimate the planned prioritization agent cannot tell a one-hour fix from a week of work. Both fields come before the AI features so the agents are built on the final task model.

## Scope
- New status `blocked`: allowed by the API and the database (a migration over existing data), shown and chosen everywhere a status is today (board, list, filters, the task modal, the card and row menus, create and edit dialogs); the demo seed contains blocked tasks.
- Board: `blocked` is its own column and comes first — `blocked → todo → in-progress → done`.
- Estimate: an optional field of a task and of a subtask. Entered and shown in the Jira format with units `w`, `d`, `h`, `m`, where 1w = 5d and 1d = 8h, e.g. `1d 4h`; shown with the total in hours, e.g. `1d 4h (12h)`. Stored as a whole number of minutes. Can be cleared.
- Estimate is edited in the create and edit dialogs and shown on the board card and in the task modal.

## Out of scope
- A reason or a link to the blocking task (write it in the description).
- Summing subtask estimates into the parent, or any automatic estimate (also not from decomposition): a person sets every estimate.
- Time tracking (logged / remaining time), sorting or filtering by estimate.
- The AI features (tasks 0006–0008).

## Acceptance criteria
"0003 AC-FE-NN" and "0004 AC-FE-NN" name acceptance criteria of tasks 0003 and 0004; IDs without a task number belong to this task. "The task modal" is the dialog in which a task or a subtask opens over the list or the board (0004). "Estimate" is the optional amount of work a person gives a task or a subtask; the API carries it as a whole number of minutes, or as empty when there is none. "The usual validation error" is the error response the API already returns for an invalid field, such as a title that is too long. "Readable" has the meaning of 0004: text contrast of at least 4.5:1 for body text and 3:1 for large text, control borders and accent marks against their background, checked in light and in dark mode. The rules that 0003 AC-FE-40 … AC-FE-46 set for every screen apply to every screen this task changes.

### Backend

- **AC-BE-01** — A task can be created and changed to `blocked`
  Given a running API,
  When a client creates a task with status `blocked`, and changes another task from `todo` to `blocked` and later back to `in-progress`,
  Then each request succeeds, and reading the tasks returns the status that was last set.

- **AC-BE-02** — The list can be filtered by `blocked`
  Given tasks in all four statuses,
  When a client lists the tasks filtered by status `blocked`,
  Then only the blocked tasks are returned; filtering by each of the other three statuses never returns a blocked task.

- **AC-BE-03** — An unknown status is still rejected
  Given a running API,
  When a client creates or changes a task with a status outside `todo`, `in-progress`, `done`, `blocked` (for example `waiting`),
  Then the request fails with the usual validation error and nothing is stored.

- **AC-BE-04** — A blocked subtask counts as not done
  Given a task with three subtasks: one `done`, one `blocked`, one `todo`,
  When a client reads the task or lists the tasks,
  Then its subtask progress is 1 done out of 3.

- **AC-BE-05** — Existing data survives the upgrade
  Given a database created before this task, holding tasks and subtasks in each of the three old statuses,
  When the app is started on the new version,
  Then every task keeps its id, status and other fields, has no estimate, and can afterwards be changed to `blocked`.

- **AC-BE-06** — A task and a subtask can be created with or without an estimate
  Given a running API,
  When a client creates a task with an estimate of 720 minutes, a subtask with an estimate of 30 minutes, and a third task with no estimate,
  Then reading each of them on its own and in the list returns 720, 30 and no estimate respectively.

- **AC-BE-07** — An estimate can be set, changed and cleared
  Given a task without an estimate,
  When a client sets its estimate to 90 minutes, then to 2400 minutes, then clears it,
  Then after each change reading the task and the list returns 90, 2400 and no estimate.

- **AC-BE-08** — Changing other fields keeps the estimate
  Given a task with an estimate of 480 minutes,
  When a client changes only its title, its status or its priority,
  Then the estimate is still 480 minutes.

- **AC-BE-09** — An invalid estimate is rejected
  Given a task with an estimate of 60 minutes,
  When a client creates a task or changes that task with an estimate that is negative, zero, not a whole number (for example 1.5), not a number (for example `"1d"`), or above the upper limit,
  Then the request fails with the usual validation error and the stored estimate stays 60.
  The accepted range is 1 minute to 124 800 minutes (52 weeks of 5 days of 8 hours); both ends are accepted.

- **AC-BE-10** — The demo data shows both features
  Given an empty database,
  When the demo data is loaded,
  Then it contains at least two blocked tasks, one of them a subtask; some tasks and at least one subtask have an estimate, and some have none.

### Frontend

**The estimate format.** These rules can be checked on their own, without the UI, and every screen below uses them.

- **AC-FE-01** — Reading an estimate a person typed
  Given the units `w` (week), `d` (day), `h` (hour), `m` (minute), where 1w = 5d and 1d = 8h,
  When a person enters text made of one or more parts, each a whole number followed directly by a unit, parts separated by spaces or written together,
  Then the estimate is the sum of the parts: `1d 4h` = 720 minutes, `90m` = 90, `2w` = 4800, `4h 1d` = 720 (any order), `  3h  ` = 180 (spaces around and between parts ignored), `1D 4H` = 720 (capital letters accepted), `1d4h` = 720 (parts written together).

- **AC-FE-02** — Text that is not an estimate is rejected
  Given the same rules,
  When the text is a number without a unit (`5`), has an unknown unit (`3x`, `2y`), a unit without a number (`h`), a negative or decimal number (`-2h`, `1.5h`), the same unit twice (`1h 2h`), adds up to zero (`0h`, `0d 0m`) or exceeds the upper limit of AC-BE-09,
  Then it is not accepted as an estimate.

- **AC-FE-03** — An empty field means no estimate
  Given the same rules,
  When the text is empty or only spaces,
  Then it means "no estimate", not an error.

- **AC-FE-04** — How an estimate is shown
  Given an estimate in minutes,
  When it is shown,
  Then it is split into the largest units first, zero parts left out, followed by the total in hours in brackets: 720 → `1d 4h (12h)`, 4800 → `2w (80h)`, 750 → `1d 4h 30m (12.5h)`. The total in hours is left out when the estimate has no week or day part, because it would repeat the text: 90 → `1h 30m`, 30 → `30m`, 240 → `4h`. The total has at most two decimals with trailing zeros dropped: 500 → `1d 20m (8.33h)`. Text typed in another form is shown in this form: `90m` is shown as `1h 30m`.

**Blocked status.**

- **AC-FE-05** — The board has a blocked column first
  Given tasks in all four statuses,
  When a person opens the board,
  Then it shows four columns in the order `blocked`, `todo`, `in-progress`, `done`; each blocked task appears only in the first column; an empty blocked column looks like any other empty column.

- **AC-FE-06** — Blocked can be chosen wherever a status is chosen today
  Given a task in `todo`,
  When a person sets it to `blocked` from each place a status can be changed today — the board card menu, the list row menu, the task modal, the edit dialog — and also creates a new task and a new subtask with status `blocked`,
  Then each change is saved, and the task appears as blocked in the blocked column of the board, in the list and in the task modal without reloading the page; the other ways a card moves between columns today work for the blocked column too.

- **AC-FE-07** — The status filter offers blocked
  Given tasks in all four statuses,
  When a person filters the list by `blocked`,
  Then only blocked tasks are shown; the filter offers all four statuses and works as it does for the other three.

- **AC-FE-08** — Blocked has its own readable look
  Given a blocked task,
  When it is shown on the board, in the list and in the task modal, in light and in dark mode,
  Then its status mark is labelled "Blocked" in words, differs in colour from the marks of the other three statuses, and is readable.

**Estimate.**

- **AC-FE-09** — An estimate can be entered when creating a task or a subtask
  Given the create dialog of a task and the create dialog of a subtask,
  When a person types `1d 4h` into the estimate field and saves,
  Then the new task or subtask has an estimate of 720 minutes and shows `1d 4h (12h)`; when the field is left empty, it is created without an estimate.

- **AC-FE-10** — An estimate can be changed and cleared in the edit dialog
  Given a task and a subtask with an estimate of 720 minutes,
  When a person opens the edit dialog,
  Then the field shows `1d 4h`; changing it to `2h` and saving shows `2h` everywhere; emptying the field and saving removes the estimate, and nothing about the estimate is shown any more.

- **AC-FE-11** — An invalid estimate is explained next to the field
  Given the create or the edit dialog,
  When a person types text that AC-FE-02 rejects (for example `3x`) and tries to save,
  Then the dialog does not save, a message next to the estimate field says what is wrong and gives an example of the accepted format such as `1d 4h`, the message is announced to screen readers, the other typed fields are kept, and it disappears once the text is valid.

- **AC-FE-12** — The estimate is shown on the board card and in the task modal
  Given a task with an estimate of 720 minutes and a subtask with an estimate of 30 minutes,
  When a person views the board and opens each of them in the task modal,
  Then the card shows `1d 4h (12h)` and the modal shows `1d 4h (12h)` for the task and `30m` for the subtask, labelled so that it reads as an estimate.

- **AC-FE-13** — Nothing is shown when there is no estimate
  Given a task without an estimate,
  When it is shown on the board card and in the task modal,
  Then no estimate text, placeholder, zero or empty label is shown for it on the card; the modal shows no estimate value.

- **AC-FE-14** — Estimates are not summed or used for ordering
  Given a task with an estimate of 2h whose two subtasks have estimates of 1h and 3h,
  When a person views the board, the list and the task modal,
  Then the task shows `2h` — its own estimate, not a sum; the list offers no sorting or filtering by estimate.

## Phases

### Phase 1 — Contract and backend
Goal: the shared API description knows the new status and the estimate, the API stores and returns them, and existing databases upgrade without loss. The contract part is reviewed by both the backend and the frontend reviewers.
Steps:
- Add `blocked` to the set of task statuses used when creating, changing, filtering and returning a task.
- Add the optional estimate, in whole minutes with the bounds of AC-BE-09, to a returned task and subtask, to creating a task or a subtask, and to changing one, where it can also be cleared.
- Allow `blocked` in the database and add the estimate, with a migration that keeps every existing task as it was and without an estimate.
- Store, return, change and clear the estimate; keep it when other fields change; reject invalid values with the usual validation error.
- Make sure subtask progress and the status filter treat `blocked` correctly.
- Add blocked tasks and estimates to the demo data.
- Update the contract's and the API's module documentation.
Delivers: AC-BE-01 … AC-BE-10.

### Phase 2 — Frontend
Goal: a person sees and sets the blocked status and the estimate everywhere the task asks for it.
Steps:
- Apply the estimate format rules for reading typed text and for showing an estimate.
- Add the blocked column first on the board and offer `blocked` in every place a status is shown or chosen, with its own readable look in light and dark mode.
- Add the estimate field to the create and edit dialogs of a task and a subtask, with the inline message for invalid text and clearing by emptying the field.
- Show the estimate on the board card and in the task modal, and nothing when there is none.
- Update the web app's module documentation.
Delivers: AC-FE-01 … AC-FE-14.

## Decisions
- 2026-11-30 — The status and the estimate come before all AI work, in one task (engineer).
- 2026-11-30 — `blocked` means "still relevant, but blocked by something"; it is a board column placed first, before `todo` (engineer).
- 2026-11-30 — Estimate format as in Jira: `w`, `d`, `h`, `m`; 1w = 5d, 1d = 8h; shown as `1d 4h (12h)`; optional (engineer).
- 2026-11-30 — Edited in the create and edit dialogs, shown on the board card and in the task modal (engineer).
- 2026-11-30 — No reason field for `blocked`: the reason goes in the description (engineer).
- 2026-11-30 — Full flow: contract, migration, backend and UI change (engineer).
- 2026-11-30 — Analyst's proposals accepted: estimate 1 … 124 800 minutes, zero rejected; any order, capital letters and parts written together (`1d4h`) accepted; decimals and repeated units rejected; the hours total shown only with a week or day part, at most two decimals (engineer).
- 2026-11-30 — Contract and backend in one phase (Phase 1), frontend in Phase 2 (engineer).
- 2026-11-30 — Subtask estimates are not summed into the parent, and decomposition does not set estimates: a person does it (engineer; may revisit after manual testing).
- 2026-11-30 — The list row shows the estimate too (review phase 2, finding 2; option a) (engineer).

## Open questions
_None._

## Result
- Delivered: AC-BE-01 … AC-BE-10, AC-FE-01 … AC-FE-14 (with the list row also showing the estimate, per Decisions) and a harness change: a single-file `rm` no longer asks for permission.
- QA: run 1, 30 steps — GO: 29 PASS, S28 N/A (moving cards by drag and drop; the board has none by decision of 0004). API steps ran on the runner's own instances with temporary databases, including a real upgrade from the 0004 version.
- Known limitations: the estimate is not summed from subtasks and is not used for sorting or filtering (by decision); an existing database gets the new status and field on start, but blocked tasks and estimates of the demo appear only after a fresh seed.
