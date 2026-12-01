import {
  AI_TASK_IMPROVEMENT_MIN_DESCRIPTION_LENGTH,
  AI_TASK_IMPROVEMENT_MIN_TITLE_LENGTH,
} from "@packages/contract";

export const TASK_IMPROVE_LABEL = "Improve task";
export const TASK_IMPROVE_PENDING_LABEL = "Improving…";

// The static text of the info popover (and the action's description): the two minimums.
export const TASK_IMPROVE_REQUIREMENTS = `Needs a title of at least ${AI_TASK_IMPROVEMENT_MIN_TITLE_LENGTH} characters and a description of at least ${AI_TASK_IMPROVEMENT_MIN_DESCRIPTION_LENGTH}.`;
export const TASK_IMPROVE_INFO_LABEL = "When can the task be improved?";

export const TASK_IMPROVE_PROPOSAL_LABELS = {
  heading: "Proposal",
  title: "Title",
  description: "Description",
  accept: "Accept",
  dismiss: "Dismiss",
} as const;

export const TASK_IMPROVE_LOADING_ANNOUNCEMENT = "Improving the task…";
export const TASK_IMPROVE_PROPOSAL_ANNOUNCEMENT = "A proposal is ready below. Accept or dismiss it.";

// Plain words for every failure; no code or technical text reaches the person.
export const TASK_IMPROVE_FAILURE_MESSAGES = {
  "unavailable": "AI unavailable. Try again later, or save the task without the improvement.",
  "invalid-output": "The AI did not return a usable proposal. Try again, or save the task as it is.",
  "rate-limited": "Too many requests. Try again in a minute.",
  "validation": "The title or the description is too short or too long to improve. Check the text and try again.",
  "failed": "Could not improve the task. Try again, or save the task as it is.",
} as const;
