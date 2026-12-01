export const DAILY_PLAN_ACTION_LABEL = "Plan my day";
export const DAILY_PLAN_PENDING_LABEL = "Planning…";

export const DAILY_PLAN_LOADING_ANNOUNCEMENT = "Building your plan…";

// Plain words for every failure of the plan request; no code or technical text reaches the person.
export const DAILY_PLAN_FAILURE_MESSAGES = {
  "unavailable": "AI unavailable. Try again later.",
  "invalid-output": "The AI did not return a usable plan. Try again.",
  "not-found": "This team member no longer exists. Choose who you are again.",
  "rate-limited": "Too many requests. Try again in a minute.",
  "validation": "The plan cannot be built right now. Reload the page and try again.",
  "failed": "Could not build the plan. Check your connection and try again.",
} as const;

export const DAILY_PLAN_UI_LABELS = {
  planHeading: "Today's plan",
  nothingHeading: "No open tasks to plan",
  nothingText: "You have no open tasks assigned to you, so there is nothing to plan.",
  onlyBlockedText: "Nothing workable for today: every open task is blocked.",
  orderLabel: "Tasks in the order to do them",
  blockedHeading: "Blocked — remove the blocker",
  blockedLabel: "Blocked tasks",
  subtaskOf: "Subtask of",
  reasonLabel: "Why",
  noteLabel: "What to do",
} as const;
