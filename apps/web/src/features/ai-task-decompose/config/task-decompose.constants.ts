import { TASK_MAX_DESCRIPTION_LENGTH, TASK_MAX_TITLE_LENGTH } from "@packages/contract";

export const TASK_DECOMPOSE_LABEL = "Split into subtasks";
export const TASK_DECOMPOSE_PENDING_LABEL = "Splitting…";

export const TASK_DECOMPOSE_LOADING_ANNOUNCEMENT = "Splitting the task…";
export const TASK_DECOMPOSE_ACCEPTING_ANNOUNCEMENT = "Creating the subtasks…";
export const TASK_DECOMPOSE_NOT_WORTH_ANNOUNCEMENT = "The AI suggests not splitting this task.";
export const TASK_DECOMPOSE_NEEDS_DETAIL_ANNOUNCEMENT = "The AI needs more detail in the task.";
export const TASK_DECOMPOSE_PROPOSALS_ANNOUNCEMENT = "Proposed subtasks are ready. Edit, remove, reject or accept them.";

// Plain words for every failure of the decompose request; no code or technical text reaches the person.
export const TASK_DECOMPOSE_FAILURE_MESSAGES = {
  "unavailable": "AI unavailable. Try again later.",
  "invalid-output": "The AI did not return a usable answer. Try again.",
  "not-found": "This task no longer exists. Close this window and check the board.",
  "subtask-depth": "A subtask cannot be split into subtasks.",
  "rate-limited": "Too many requests. Try again in a minute.",
  "validation": "This task cannot be split right now. Reload the page and try again.",
  "failed": "Could not split the task. Try again.",
} as const;

// Plain words for every failure of "Accept"; the list and its edits stay.
export const TASK_SUBTASKS_CREATE_FAILURE_MESSAGES = {
  "not-found": "This task no longer exists, so the subtasks were not created.",
  "subtask-depth": "A subtask cannot have subtasks, so nothing was created.",
  "rate-limited": "Too many requests. Try again in a minute.",
  "validation": "Some proposals cannot be saved. Check their titles and descriptions and try again.",
  "unreadable": "The subtasks may have been created. Check the subtask list before you try again.",
  "failed": "Could not create the subtasks. Your proposals are kept; try again.",
} as const;

export const TASK_DECOMPOSE_FIELD_MESSAGES = {
  titleEmpty: "Enter a title.",
  titleTooLong: `The title is too long (${TASK_MAX_TITLE_LENGTH} characters at most).`,
  descriptionTooLong: `The description is too long (${TASK_MAX_DESCRIPTION_LENGTH} characters at most).`,
  invalid: "Check this text.",
} as const;

export const TASK_DECOMPOSE_UI_LABELS = {
  proposalsHeading: "Proposed subtasks",
  proposalsHint: "Open a proposal to edit it. Nothing is created until you accept.",
  titleField: "Title",
  descriptionField: "Description",
  rejectAll: "Reject all",
  accepting: "Creating…",
  close: "Close",
  untitledProposal: "Untitled proposal",
  untitledRemove: "untitled proposal",
  removePrefix: "Remove",
  createVerb: "Create",
  subtaskOne: "subtask",
  subtaskMany: "subtasks",
  needsFix: "Needs a fix",
  notWorthHeading: "Splitting is not worth it",
  needsDetailHeading: "The task needs more detail",
  needsDetailHint: "Add these details to the task (Edit) and decompose again.",
  disabledWhileProposals: "Reject or accept the proposed subtasks first.",
} as const;
