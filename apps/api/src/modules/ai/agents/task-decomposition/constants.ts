// The data blocks of the model input: the task text goes only between these tags (`prompt.ts`).
export const TASK_DECOMPOSITION_TITLE_TAG = "task_title";
export const TASK_DECOMPOSITION_DESCRIPTION_TAG = "task_description";

// Name of the structured output (letters, digits, "_" and "-" only: the provider's rule for a format name).
export const TASK_DECOMPOSITION_OUTPUT_NAME = "task_decomposition";

// The feature's name in the logs.
export const TASK_DECOMPOSITION_AGENT_NAME = "task-decomposition";

// The agent's only tool (AC-BE-07): it reads the subtasks of the task being split.
export const LIST_SUBTASKS_TOOL_NAME = "list_subtasks";
export const LIST_SUBTASKS_TOOL_DESCRIPTION
  = "Returns the existing subtasks of the task being split: title, description and status of each. Takes no arguments.";

// Goes back to the model only (the repair call). Fixed text: never a piece of the model's or the user's text.
export const TASK_DECOMPOSITION_DUPLICATE_MESSAGE
  = "this title repeats the title of an existing subtask or of another proposal (ignoring letter case and surrounding spaces): propose a different piece of work";

// What `list_subtasks` may put into the model's history (the cost of a paid model call: 100 subtasks can hold
// ~520k characters). Each description is cut to a preview; the whole JSON stays under the budget (descriptions go
// first, then whole subtasks).
export const LIST_SUBTASKS_DESCRIPTION_PREVIEW_LENGTH = 300;
export const LIST_SUBTASKS_RESULT_BUDGET = 20_000;
// The answer to every call after the first one in a run: no data, and an order to stop calling.
export const LIST_SUBTASKS_REPEAT_MESSAGE = "The subtasks were already returned above. Call no tool again; answer now.";
