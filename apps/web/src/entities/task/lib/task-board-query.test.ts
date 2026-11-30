import type { TaskPage } from "@packages/contract";

import { describe, expect, it } from "vitest";

import { taskKeys } from "../model";
import { TaskBoardQuery } from "./task-board-query";
import { TASK_LIST_DEFAULT_OPTIONS, type TaskListOptions } from "./task-list-options";
import { TaskListQuery } from "./task-list-query";

const VIEWER_ID = "0190a3c4-7b6e-7a41-8f2b-9c1d2e3f4a5b";
const OTHER_ID = "0190a3c4-7b6e-7a41-8f2b-9c1d2e3f4a5c";

const pageOf = (page: number, hasNextPage: boolean): TaskPage => ({
  data: [],
  meta: { page, perPage: 10, itemCount: 25, pageCount: 3, hasPreviousPage: page > 1, hasNextPage },
});

describe("TaskBoardQuery", () => {
  it("drops the status and the page from the list's options, keeps the rest", () => {
    const options: TaskListOptions = { ...TASK_LIST_DEFAULT_OPTIONS, status: "done", page: 3, assignee: "mine", search: "bug", period: "7" };

    expect(TaskBoardQuery.options(options)).toEqual({ ...options, status: undefined, page: 1 });
  });

  it("asks for the status of the column and the page it is on, whatever the address holds", () => {
    const options: TaskListOptions = { ...TASK_LIST_DEFAULT_OPTIONS, status: "done", page: 4 };
    const query = new URLSearchParams(TaskListQuery.toQuery(TaskBoardQuery.columnOptions(options, "in-progress", 2)));

    expect(query.get("status")).toBe("in-progress");
    expect(query.get("page")).toBe("2");
  });

  it("gives each column its own key and no page in it", () => {
    const todo = TaskBoardQuery.key(TASK_LIST_DEFAULT_OPTIONS, "todo", VIEWER_ID);
    const done = TaskBoardQuery.key(TASK_LIST_DEFAULT_OPTIONS, "done", VIEWER_ID);

    expect(todo).not.toEqual(done);
    expect(JSON.stringify(todo)).not.toContain("\"page\"");
    expect(JSON.stringify(todo)).not.toContain("createdFrom");
  });

  it("keys a column by the period and the options, not by the page or the status of the address", () => {
    const base = TaskBoardQuery.key(TASK_LIST_DEFAULT_OPTIONS, "todo", VIEWER_ID);

    expect(TaskBoardQuery.key({ ...TASK_LIST_DEFAULT_OPTIONS, page: 5, status: "done" }, "todo", VIEWER_ID)).toEqual(base);
    expect(TaskBoardQuery.key({ ...TASK_LIST_DEFAULT_OPTIONS, period: "7" }, "todo", VIEWER_ID)).not.toEqual(base);
    expect(TaskBoardQuery.key({ ...TASK_LIST_DEFAULT_OPTIONS, search: "x" }, "todo", VIEWER_ID)).not.toEqual(base);
    expect(TaskBoardQuery.key({ ...TASK_LIST_DEFAULT_OPTIONS, sortKey: "priority" }, "todo", VIEWER_ID)).not.toEqual(base);
  });

  it("gives `mine` of a viewer and that viewer chosen by id one key", () => {
    const mine = TaskBoardQuery.key({ ...TASK_LIST_DEFAULT_OPTIONS, assignee: "mine" }, "todo", VIEWER_ID);
    const chosen = TaskBoardQuery.key({ ...TASK_LIST_DEFAULT_OPTIONS, assignee: VIEWER_ID }, "todo", OTHER_ID);

    expect(mine).toEqual(chosen);
  });

  it("sits under the lists, so every list invalidation refreshes the columns, and apart from a list page", () => {
    const column = TaskBoardQuery.key(TASK_LIST_DEFAULT_OPTIONS, "todo", VIEWER_ID);

    expect(column.slice(0, 2)).toEqual(taskKeys.lists());
    expect(column).not.toEqual(TaskListQuery.key({ ...TASK_LIST_DEFAULT_OPTIONS, status: "todo" }, VIEWER_ID));
  });

  it("asks for the next page only while there is one", () => {
    expect(TaskBoardQuery.nextPageParam(pageOf(1, true))).toBe(2);
    expect(TaskBoardQuery.nextPageParam(pageOf(3, false))).toBeUndefined();
  });

  it("stores the prefetched first page as an infinite query's data", () => {
    const page = pageOf(1, true);

    expect(TaskBoardQuery.firstPage(page)).toEqual({ pages: [page], pageParams: [1] });
  });
});
