import { PAGINATION_DEFAULT_PAGE } from "@packages/contract";

// "My tasks" is kept relative in the address and in the browser's request; the web server resolves it to the member.
export const TASK_ASSIGNEE_MINE = "mine";

export const TASK_LIST_FIRST_PAGE = PAGINATION_DEFAULT_PAGE;

export const TASK_LIST_PARAMS = {
  page: "page",
  status: "status",
  assignee: "assignee",
  sortKey: "sortKey",
  sortOrder: "sortOrder",
  search: "search",
  period: "period",
} as const;

// The contract's name for the assignee filter in the request to the web server.
export const TASK_LIST_REQUEST_ASSIGNEE_PARAM = "assigneeId";

// The list asks the API for tasks created from a date; the web server computes it from the period.
export const TASK_LIST_REQUEST_CREATED_FROM_PARAM = "createdFrom";
