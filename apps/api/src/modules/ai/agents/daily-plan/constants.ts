// Name of the structured output (letters, digits, "_" and "-" only: the provider's rule for a format name).
export const DAILY_PLAN_OUTPUT_NAME = "daily_plan";

// The feature's name in the logs.
export const DAILY_PLAN_AGENT_NAME = "daily-plan";

// The agent's two tools (AC-BE-07, AC-BE-09): both read only the tasks the service gave them.
export const LIST_TASKS_TOOL_NAME = "list_tasks";
export const LIST_TASKS_TOOL_DESCRIPTION
  = "Returns one page of the person's open tasks, highest priority first: id, title, a short description preview and the signals of each, and whether more pages follow. The only argument is the page number, starting at 1.";
export const GET_TASK_TOOL_NAME = "get_task";
export const GET_TASK_TOOL_DESCRIPTION
  = "Returns one of the person's open tasks in detail: title, full description, the signals and the title of the parent for a subtask. The only argument is the task id.";

// Tasks per page of `list_tasks` (Q-3); a page size is not an argument, so the model cannot ask for more.
export const LIST_TASKS_PAGE_SIZE = 20;

// Whole days.
export const DAILY_PLAN_MS_PER_DAY = 86_400_000;

// What a tool may put into the model's history (the cost of a paid model call). The list shows each description as a
// preview; the whole JSON of one answer stays under the budget (a description goes first). A task is never dropped from
// a page: when previews are not enough the titles are cut.
export const LIST_TASKS_DESCRIPTION_PREVIEW_LENGTH = 300;
export const DAILY_PLAN_RESULT_BUDGET = 20_000;
// Last resort for a page whose titles alone are over the budget (characters that JSON escapes take up to 6 each).
export const LIST_TASKS_FALLBACK_TITLE_LENGTH = 60;

// Detail reads that return data in one run (Q-6); later ones get the fixed text below.
export const GET_TASK_MAX_READS = 10;
export const GET_TASK_MAX_ID_LENGTH = 64;

// Fixed texts: never a piece of the model's or the user's text, and no data of any task.
export const GET_TASK_UNAVAILABLE_MESSAGE = "This task is not available.";
// A page or a task already returned in this run is not returned again: every result stays in the model's history and
// is sent with each later call, so a repeat (also several in one response) would multiply the cost of the run.
export const listTasksRepeatMessage = (page: number) => `Page ${page} was already returned above.`;
export const GET_TASK_REPEAT_MESSAGE = "This task was already returned above.";
export const GET_TASK_LIMIT_MESSAGE = "No more task details can be read in this run. Answer with what you already have.";

// Go back to the model only (the repair call), as the schema's issue messages.
export const DAILY_PLAN_UNKNOWN_TASK_MESSAGE = "this id is not among the considered open tasks: use only ids returned by the tools";
export const DAILY_PLAN_REPEATED_TASK_MESSAGE = "this task is listed more than once: list every task once, in the order or in the blocked section";
export const DAILY_PLAN_BLOCKED_IN_ORDER_MESSAGE = "a blocked task belongs only in the blocked section, not in the order";
export const DAILY_PLAN_WORKABLE_IN_BLOCKED_MESSAGE = "only a blocked task belongs in the blocked section";
export const DAILY_PLAN_MISSING_BLOCKED_MESSAGE = "the blocked section must hold every blocked task of the considered tasks";
export const dailyPlanOrderLengthMessage = (expectedLength: number) =>
  `the order must hold exactly ${expectedLength} workable tasks (todo or in-progress)`;
