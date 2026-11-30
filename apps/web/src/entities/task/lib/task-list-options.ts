import type { PaginationSortOrder, TaskSortKey, TaskStatus } from "@packages/contract";

import {
  PAGINATION_DEFAULT_PAGE,
  TASK_DEFAULT_SORT_KEY,
  TASK_DEFAULT_SORT_ORDER,
  taskListInputSchema,
} from "@packages/contract";

import { TASK_ASSIGNEE_MINE, TASK_LIST_PARAMS } from "../config/task.constants";
import { TASK_PERIOD_DEFAULT, type TaskPeriod } from "../config/task.periods";
import { TaskPeriods } from "./task-period";

// "mine", "unassigned" or a member id.
export type TaskAssigneeFilter = string;

export type TaskListOptions = {
  readonly page: number;
  readonly status?: TaskStatus;
  readonly assignee?: TaskAssigneeFilter;
  readonly sortKey: TaskSortKey;
  readonly sortOrder: PaginationSortOrder;
  readonly search?: string;
  readonly period: TaskPeriod;
};

export const TASK_LIST_DEFAULT_OPTIONS: TaskListOptions = {
  page: PAGINATION_DEFAULT_PAGE,
  sortKey: TASK_DEFAULT_SORT_KEY,
  sortOrder: TASK_DEFAULT_SORT_ORDER,
  period: TASK_PERIOD_DEFAULT,
};

// The task list options as they live in the address: an invalid value falls back to its default, silently, and a
// default value leaves nothing in the address.
export class TaskListOptionsCodec {
  static read(params: URLSearchParams): TaskListOptions {
    const shape = taskListInputSchema.shape;
    const page = shape.page.safeParse(TaskListOptionsCodec.get(params, TASK_LIST_PARAMS.page));
    const status = shape.status.safeParse(TaskListOptionsCodec.get(params, TASK_LIST_PARAMS.status));
    const sortKey = shape.sortKey.safeParse(TaskListOptionsCodec.get(params, TASK_LIST_PARAMS.sortKey));
    const sortOrder = shape.sortOrder.safeParse(TaskListOptionsCodec.get(params, TASK_LIST_PARAMS.sortOrder));
    const search = shape.search.safeParse(TaskListOptionsCodec.get(params, TASK_LIST_PARAMS.search));
    const assignee = TaskListOptionsCodec.readAssignee(TaskListOptionsCodec.get(params, TASK_LIST_PARAMS.assignee));

    return {
      page: page.success ? page.data : TASK_LIST_DEFAULT_OPTIONS.page,
      status: status.success ? status.data : undefined,
      assignee,
      sortKey: sortKey.success ? sortKey.data : TASK_LIST_DEFAULT_OPTIONS.sortKey,
      sortOrder: sortOrder.success ? sortOrder.data : TASK_LIST_DEFAULT_OPTIONS.sortOrder,
      search: search.success ? search.data : undefined,
      period: TaskPeriods.read(TaskListOptionsCodec.get(params, TASK_LIST_PARAMS.period)),
    };
  }

  static write(options: TaskListOptions): URLSearchParams {
    const params = new URLSearchParams();

    if (options.page !== TASK_LIST_DEFAULT_OPTIONS.page) params.set(TASK_LIST_PARAMS.page, String(options.page));
    if (options.status !== undefined) params.set(TASK_LIST_PARAMS.status, options.status);
    if (options.assignee !== undefined) params.set(TASK_LIST_PARAMS.assignee, options.assignee);
    if (options.sortKey !== TASK_LIST_DEFAULT_OPTIONS.sortKey) params.set(TASK_LIST_PARAMS.sortKey, options.sortKey);

    if (options.sortOrder !== TASK_LIST_DEFAULT_OPTIONS.sortOrder) {
      params.set(TASK_LIST_PARAMS.sortOrder, options.sortOrder);
    }

    if (options.search !== undefined) params.set(TASK_LIST_PARAMS.search, options.search);
    if (options.period !== TASK_LIST_DEFAULT_OPTIONS.period) params.set(TASK_LIST_PARAMS.period, options.period);
    return params;
  }

  private static readAssignee(value: string | undefined): TaskAssigneeFilter | undefined {
    if (value === TASK_ASSIGNEE_MINE) return value;
    const filter = taskListInputSchema.shape.assigneeId.safeParse(value);

    return filter.success ? filter.data : undefined;
  }

  // A missing parameter is `undefined`, so the schema default applies; an empty one is an invalid value.
  private static get(params: URLSearchParams, name: string): string | undefined {
    return params.get(name) ?? undefined;
  }
}
