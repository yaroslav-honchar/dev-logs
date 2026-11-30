import { PAGINATION_MAX_SEARCH_LENGTH } from "@packages/contract";

import {
  TASK_LIST_DEFAULT_OPTIONS,
  TASK_LIST_FIRST_PAGE,
  TASK_PERIOD_ALL,
  type TaskListOptions,
} from "../../../entities/task";

type TasksFilterPatch = Partial<Omit<TaskListOptions, "page">>;

// The options that differ from their defaults and show as a removable chip under the title (sort and search do not).
export type TasksFilterChipId = "status" | "assignee" | "period";

// Why a list shows nothing, which decides what the empty state offers.
export type TasksFilterEmptyKind = "page" | "filters" | "period" | "none";

const CHIP_RESETS = {
  status: { status: undefined },
  assignee: { assignee: undefined },
  period: { period: TASK_LIST_DEFAULT_OPTIONS.period },
} as const satisfies Record<TasksFilterChipId, TasksFilterPatch>;

export class TasksFilterRules {
  // Any change of the status, assignee, sort, search or period shows the first page of the new result.
  static change(options: TaskListOptions, patch: TasksFilterPatch): TaskListOptions {
    return { ...options, ...patch, page: TASK_LIST_FIRST_PAGE };
  }

  // Clearing the filters keeps the chosen sort.
  static clear(options: TaskListOptions): TaskListOptions {
    return { ...TASK_LIST_DEFAULT_OPTIONS, sortKey: options.sortKey, sortOrder: options.sortOrder };
  }

  // "View options" → "Reset": status, assignee, sort and period back to their defaults; the search keeps its text.
  static resetViewOptions(options: TaskListOptions): TaskListOptions {
    return { ...TASK_LIST_DEFAULT_OPTIONS, search: options.search };
  }

  // The board has no status option (its columns are the statuses), so it shows no status chip either.
  static chips(options: TaskListOptions, canFilterByStatus = true): readonly TasksFilterChipId[] {
    return [
      ...(options.status === undefined || !canFilterByStatus ? [] : ["status" as const]),
      ...(options.assignee === undefined ? [] : ["assignee" as const]),
      ...(options.period === TASK_LIST_DEFAULT_OPTIONS.period ? [] : ["period" as const]),
    ];
  }

  static removeChip(options: TaskListOptions, id: TasksFilterChipId): TaskListOptions {
    return TasksFilterRules.change(options, CHIP_RESETS[id]);
  }

  // A page past the last one, filters that match nothing, a period that holds nothing (the tasks may be older: the
  // period can be widened), or no tasks at all.
  static emptyKind(options: TaskListOptions): TasksFilterEmptyKind {
    if (options.page > TASK_LIST_FIRST_PAGE) return "page";
    return TasksFilterRules.resultEmptyKind(options);
  }

  // The same without the page: the board has no pages to be past the end of.
  static resultEmptyKind(options: TaskListOptions): Exclude<TasksFilterEmptyKind, "page"> {
    if (TasksFilterRules.hasFilters(options)) return "filters";
    return options.period === TASK_PERIOD_ALL ? "none" : "period";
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
