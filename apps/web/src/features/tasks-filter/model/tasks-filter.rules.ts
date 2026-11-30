import { PAGINATION_MAX_SEARCH_LENGTH } from "@packages/contract";

import { TASK_LIST_DEFAULT_OPTIONS, TASK_LIST_FIRST_PAGE, type TaskListOptions } from "../../../entities/task";

type TasksFilterPatch = Partial<Omit<TaskListOptions, "page">>;

export class TasksFilterRules {
  // Any change of the status, assignee, sort or search shows the first page of the new result.
  static change(options: TaskListOptions, patch: TasksFilterPatch): TaskListOptions {
    return { ...options, ...patch, page: TASK_LIST_FIRST_PAGE };
  }

  // Clearing the filters keeps the chosen sort.
  static clear(options: TaskListOptions): TaskListOptions {
    return { ...TASK_LIST_DEFAULT_OPTIONS, sortKey: options.sortKey, sortOrder: options.sortOrder };
  }

  static sortValue(choice: Pick<TaskListOptions, "sortKey" | "sortOrder">): string {
    return `${choice.sortKey}:${choice.sortOrder}`;
  }

  static hasFilters(options: TaskListOptions): boolean {
    return options.status !== undefined || options.assignee !== undefined || options.search !== undefined;
  }

  static searchFromDraft(draft: string): string | undefined {
    return draft.trim() || undefined;
  }

  // A search over the limit is not sent: the hint says so.
  static searchHint(draft: string): string | undefined {
    if (draft.length <= PAGINATION_MAX_SEARCH_LENGTH) return undefined;
    return `Search can have at most ${PAGINATION_MAX_SEARCH_LENGTH} characters (now ${draft.length}).`;
  }
}
