import type { TaskPage, TaskStatus } from "@packages/contract";
import type { InfiniteData } from "@tanstack/react-query";

import { TASK_LIST_FIRST_PAGE } from "../config/task.constants";
import { type TaskColumnKeyInput, taskKeys } from "../model";
import { type TaskListOptions } from "./task-list-options";
import { TaskListQuery } from "./task-list-query";

// One query per board column: the list endpoint filtered by the column's status. The key holds the options and the
// status but no page (the pages of a column are the entries of one cached infinite query), and it is built here for
// the server prefetch and the browser alike.
export class TaskBoardQuery {
  // The list's options as the board uses them: no status (the columns are the statuses) and no page.
  static options(options: TaskListOptions): TaskListOptions {
    return { ...options, status: undefined, page: TASK_LIST_FIRST_PAGE };
  }

  static columnOptions(options: TaskListOptions, status: TaskStatus, page: number): TaskListOptions {
    return { ...options, status, page };
  }

  static key(options: TaskListOptions, status: TaskStatus, memberId: string) {
    const { createdFrom: _createdFrom, page: _page, ...input } = TaskListQuery.toInput(
      TaskBoardQuery.columnOptions(options, status, TASK_LIST_FIRST_PAGE),
      memberId,
    );
    const keyInput: TaskColumnKeyInput = { ...input, period: options.period };

    return taskKeys.column(keyInput);
  }

  static nextPageParam(lastPage: TaskPage): number | undefined {
    return lastPage.meta.hasNextPage ? lastPage.meta.page + 1 : undefined;
  }

  // What the server prefetch stores: the first page of a column, in the shape of an infinite query.
  static firstPage(page: TaskPage): InfiniteData<TaskPage, number> {
    return { pages: [page], pageParams: [TASK_LIST_FIRST_PAGE] };
  }
}
