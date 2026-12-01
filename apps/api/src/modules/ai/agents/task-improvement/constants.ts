import { PROMPT_ESCAPED_ANGLE } from "../../prompt/data-block";

// The description template of "Improve task" (task 0006, AC-BE-03): four sections, each heading alone on its own line,
// in this order. The prompt and the output check both read these constants, so they cannot drift apart.
export const TASK_IMPROVEMENT_HEADINGS = {
  en: ["Goal", "What to do", "Done criteria", "Notes"],
  uk: ["Мета", "Що зробити", "Критерії готовності", "Нотатки"],
} as const;

// A section with nothing to put in it keeps its heading and this single line (AC-LLM-02).
export const TASK_IMPROVEMENT_EMPTY_ITEM = "-";

// The only list marker the description may use.
export const TASK_IMPROVEMENT_LIST_MARKER = "- ";

// The data blocks of the model input: the task text goes only between these tags (`prompt.ts`).
export const TASK_IMPROVEMENT_TITLE_TAG = "task_title";
export const TASK_IMPROVEMENT_DESCRIPTION_TAG = "task_description";

// Replaces "<" (or a look-alike: "＜", "﹤", "&lt;", "&#60;", "&#x3c;") where the task text spells one of the tags above,
// also with invisible characters hidden in it, so the text can never open or close a block.
export const TASK_IMPROVEMENT_ESCAPED_ANGLE = PROMPT_ESCAPED_ANGLE;

// Name of the structured output (letters, digits, "_" and "-" only: the provider's rule for a format name).
export const TASK_IMPROVEMENT_OUTPUT_NAME = "task_improvement";

// The feature's name in the logs.
export const TASK_IMPROVEMENT_AGENT_NAME = "task-improvement";

const TASK_IMPROVEMENT_HEADINGS_LIST = `English: ${TASK_IMPROVEMENT_HEADINGS.en.join(", ")}; Ukrainian: ${TASK_IMPROVEMENT_HEADINGS.uk.join(", ")}`;

// Goes back to the model only (the repair call). Fixed text: never a piece of the model's or the user's text.
export const TASK_IMPROVEMENT_TEMPLATE_MESSAGES = {
  "no-headings":
    `the description has no section headings. Write the four headings, each alone on its own line, exactly as given (${TASK_IMPROVEMENT_HEADINGS_LIST})`,
  "mixed-heading-sets":
    `the description mixes English and Ukrainian headings. Use one set only, the one for the language of the input (${TASK_IMPROVEMENT_HEADINGS_LIST})`,
  "missing-or-reordered":
    `the description must have each of the four headings exactly once, alone on its own line, in this order (${TASK_IMPROVEMENT_HEADINGS_LIST})`,
  "text-before-first-heading": "the description must start with the first heading; move the text before it into a section",
  "empty-section":
    `every section needs at least one line under its heading; write a single "${TASK_IMPROVEMENT_EMPTY_ITEM}" under a section with nothing to put in it`,
} as const;

// Title checks of the output (AC-LLM-04, "one line"). Same rule as above: fixed text, goes back to the model only.
export const TASK_IMPROVEMENT_TITLE_MESSAGES = {
  "line-break": "the title must be one line: remove the line breaks",
  "control-character": "the title must not contain control or text-direction characters: remove them",
  "full-stop": "the title must not end with a full stop: remove the final full stop",
} as const;
