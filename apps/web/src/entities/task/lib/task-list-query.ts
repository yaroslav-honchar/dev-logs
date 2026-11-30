import type { TaskListInput } from "@packages/contract";

import { taskListInputSchema } from "@packages/contract";

import { TASK_ASSIGNEE_MINE, TASK_LIST_REQUEST_ASSIGNEE_PARAM } from "../config/task.constants";
import { taskKeys } from "../model";
import { type TaskListOptions } from "./task-list-options";

type QueryRecord = Record<string, string>;

interface RequestIssue {
  readonly path: PropertyKey[];
  readonly message: string;
}

export type TaskListRequest =
  | { readonly success: true; readonly data: TaskListInput }
  | { readonly success: false; readonly issues: readonly RequestIssue[] };

// The request of the browser to the web server and what the web server makes of it. The browser never sends a
// member id for "mine": the web server resolves it from the current-member cookie.
export class TaskListQuery {
  static toRecord(options: TaskListOptions): QueryRecord {
    const record: QueryRecord = {
      page: String(options.page),
      sortKey: options.sortKey,
      sortOrder: options.sortOrder,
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
  // is a plain filter. Without a member "mine" is a request that should not exist, since the gate guarantees one.
  static readRequest(record: QueryRecord, memberId: string | undefined): TaskListRequest {
    const resolved = TaskListQuery.resolveMine(record, memberId);
    if (resolved === undefined) {
      return { success: false, issues: [{ path: [TASK_LIST_REQUEST_ASSIGNEE_PARAM], message: "No current member" }] };
    }
    const input = taskListInputSchema.safeParse(resolved);
    return input.success ? input : { success: false, issues: input.error.issues };
  }

  // The input the API receives for these options and the viewer: the key of the query on both sides.
  static toInput(options: TaskListOptions, memberId: string): TaskListInput {
    return taskListInputSchema.parse(TaskListQuery.resolveMine(TaskListQuery.toRecord(options), memberId));
  }

  // The one key of the list query: the server prefetch fills it and `useTasks` reads it.
  static key(options: TaskListOptions, memberId: string) {
    return taskKeys.list(TaskListQuery.toInput(options, memberId));
  }
}
