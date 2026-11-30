import type { TaskListInput } from "@packages/contract";

import { taskListInputSchema } from "@packages/contract";

import type { TaskPeriod } from "../config/task.periods";

import {
  TASK_ASSIGNEE_MINE,
  TASK_LIST_PARAMS,
  TASK_LIST_REQUEST_ASSIGNEE_PARAM,
  TASK_LIST_REQUEST_CREATED_FROM_PARAM,
} from "../config/task.constants";
import { taskKeys } from "../model";
import { type TaskListOptions } from "./task-list-options";
import { TaskPeriods } from "./task-period";

type QueryRecord = Record<string, string>;

type RequestIssue = {
  readonly path: PropertyKey[];
  readonly message: string;
};

export type TaskListRequest =
  | { readonly success: true; readonly data: TaskListInput }
  | { readonly success: false; readonly issues: readonly RequestIssue[] };

// The request of the browser to the web server and what the web server makes of it. The browser never sends a
// member id for "mine" (the web server resolves it from the current-member cookie) and never a date: it sends the
// period, and the web server computes `createdFrom` from it when the request arrives.
export class TaskListQuery {
  static toRecord(options: TaskListOptions): QueryRecord {
    const record: QueryRecord = {
      page: String(options.page),
      sortKey: options.sortKey,
      sortOrder: options.sortOrder,
      [TASK_LIST_PARAMS.period]: options.period,
    };

    if (options.status !== undefined) record.status = options.status;
    if (options.assignee !== undefined) record[TASK_LIST_REQUEST_ASSIGNEE_PARAM] = options.assignee;
    if (options.search !== undefined) record.search = options.search;
    return record;
  }

  static toQuery(options: TaskListOptions): string {
    return new URLSearchParams(TaskListQuery.toRecord(options)).toString();
  }

  // `undefined` when the request asks for "mine" and there is no member to resolve it to.
  static resolveMine(record: QueryRecord, memberId: string | undefined): QueryRecord | undefined {
    if (record[TASK_LIST_REQUEST_ASSIGNEE_PARAM] !== TASK_ASSIGNEE_MINE) return record;
    if (memberId === undefined) return undefined;
    return { ...record, [TASK_LIST_REQUEST_ASSIGNEE_PARAM]: memberId };
  }

  // What the web server makes of the browser's request: "mine" comes from the cookie, a member id sent by the browser
  // is a plain filter, the period becomes `createdFrom`. Without a member "mine" is a request that should not exist,
  // since the gate guarantees one; a missing period is the default, an unknown one a refused request.
  static readRequest(record: QueryRecord, memberId: string | undefined, now = new Date()): TaskListRequest {
    const period = record[TASK_LIST_PARAMS.period];

    if (period !== undefined && !TaskPeriods.isPeriod(period)) {
      return { success: false, issues: [{ path: [TASK_LIST_PARAMS.period], message: "Unknown period" }] };
    }

    const resolved = TaskListQuery.resolveMine(TaskListQuery.withoutPeriod(record), memberId);

    if (resolved === undefined) {
      return { success: false, issues: [{ path: [TASK_LIST_REQUEST_ASSIGNEE_PARAM], message: "No current member" }] };
    }

    const input = taskListInputSchema.safeParse(TaskListQuery.withCreatedFrom(resolved, TaskPeriods.read(period), now));

    return input.success ? input : { success: false, issues: input.error.issues };
  }

  // The input the API receives for these options and the viewer.
  static toInput(options: TaskListOptions, memberId: string, now = new Date()): TaskListInput {
    const resolved = TaskListQuery.resolveMine(TaskListQuery.withoutPeriod(TaskListQuery.toRecord(options)), memberId);

    return taskListInputSchema.parse(TaskListQuery.withCreatedFrom(resolved, options.period, now));
  }

  // The one key of the list query: the server prefetch fills it and `useTasks` reads it. It holds the period, not
  // the date, so both sides build it the same way whatever their clocks say.
  static key(options: TaskListOptions, memberId: string) {
    const { createdFrom: _createdFrom, ...input } = TaskListQuery.toInput(options, memberId);

    return taskKeys.list({ ...input, period: options.period });
  }

  private static withoutPeriod(record: QueryRecord): QueryRecord {
    const {
      [TASK_LIST_PARAMS.period]: _period,
      [TASK_LIST_REQUEST_CREATED_FROM_PARAM]: _createdFrom,
      ...rest
    } = record;

    return rest;
  }

  private static withCreatedFrom(record: QueryRecord | undefined, period: TaskPeriod, now: Date) {
    const createdFrom = TaskPeriods.createdFrom(period, now);

    return createdFrom === undefined ? record : { ...record, [TASK_LIST_REQUEST_CREATED_FROM_PARAM]: createdFrom };
  }
}
