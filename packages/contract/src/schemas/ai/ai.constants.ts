import { TASK_SUBTASKS_CREATE_MAX_ITEMS } from "../task";

// "Improve task" needs enough text to work with; the web disables the action below these lengths.
export const AI_TASK_IMPROVEMENT_MIN_TITLE_LENGTH = 10;
export const AI_TASK_IMPROVEMENT_MIN_DESCRIPTION_LENGTH = 30;

// A step note is a short reason ("arguments rejected: ..."), never prompt text.
export const AI_TRACE_MAX_NOTE_LENGTH = 300;

// The name of a tool from a run's whitelist.
export const AI_TRACE_MAX_TOOL_NAME_LENGTH = 64;

// Decompose: reason of "not worth splitting", points of "needs more detail", proposals (each can be saved as a task).
export const AI_TASK_DECOMPOSITION_MAX_REASON_LENGTH = 500;
export const AI_TASK_DECOMPOSITION_MIN_MISSING_POINTS = 1;
export const AI_TASK_DECOMPOSITION_MAX_MISSING_POINTS = 3;
export const AI_TASK_DECOMPOSITION_MAX_MISSING_POINT_LENGTH = 300;
export const AI_TASK_DECOMPOSITION_MIN_PROPOSALS = 2;
export const AI_TASK_DECOMPOSITION_MAX_PROPOSALS = TASK_SUBTASKS_CREATE_MAX_ITEMS;

// A proposed title is one line.
export const AI_TASK_DECOMPOSITION_TITLE_LINE_BREAK_PATTERN = /[\n\r\u2028\u2029]/;
export const AI_TASK_DECOMPOSITION_TITLE_TRAILING_STOP = ".";

// Daily plan: the order holds at most this many workable tasks, a reason or a note is short text, and the agent
// considers at most this many open tasks (highest priority first). The model's own output schema is not part of the contract.
export const AI_DAILY_PLAN_MAX_ORDER_ITEMS = 10;
export const AI_DAILY_PLAN_MAX_CONSIDERED_TASKS = 100;
export const AI_DAILY_PLAN_MIN_TEXT_LENGTH = 1;
export const AI_DAILY_PLAN_MAX_TEXT_LENGTH = 300;
