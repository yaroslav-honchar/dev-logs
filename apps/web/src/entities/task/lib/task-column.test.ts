import type { Task, TaskPage } from "@packages/contract";

import { describe, expect, it } from "vitest";

import { TaskColumn } from "./task-column";

const taskOf = (id: string): Task => ({
  id,
  title: id,
  description: "",
  status: "todo",
  priority: "medium",
  parent: null,
  assignee: null,
  estimateMinutes: null,
  subtaskCount: 0,
  subtaskDoneCount: 0,
  createdAt: "2026-11-30T10:00:00.000Z",
  updatedAt: "2026-11-30T10:00:00.000Z",
});

const pageOf = (page: number, ids: string[], itemCount: number): TaskPage => ({
  data: ids.map(taskOf),
  meta: {
    page,
    perPage: 2,
    itemCount,
    pageCount: Math.ceil(itemCount / 2),
    hasPreviousPage: page > 1,
    hasNextPage: page * 2 < itemCount,
  },
});

describe("TaskColumn", () => {
  it("appends each page below the shown tasks, in order", () => {
    const pages = [pageOf(1, ["a", "b"], 5), pageOf(2, ["c", "d"], 5)];

    expect(TaskColumn.tasks(pages).map((task) => task.id)).toEqual(["a", "b", "c", "d"]);
  });

  it("drops a task that a shifted page repeats", () => {
    const pages = [pageOf(1, ["a", "b"], 5), pageOf(2, ["b", "c"], 5)];

    expect(TaskColumn.tasks(pages).map((task) => task.id)).toEqual(["a", "b", "c"]);
  });

  it("counts the full number of the column, not the cards shown", () => {
    expect(TaskColumn.count([pageOf(1, ["a", "b"], 5)])).toBe(5);
  });

  it("counts what is left to show and ends at zero", () => {
    const first = pageOf(1, ["a", "b"], 5);
    const second = pageOf(2, ["c", "d"], 5);
    const last = pageOf(3, ["e"], 5);

    expect(TaskColumn.remaining([first])).toBe(3);
    expect(TaskColumn.remaining([first, second])).toBe(1);
    expect(TaskColumn.remaining([first, second, last])).toBe(0);
  });

  it("has nothing to show for no pages", () => {
    expect(TaskColumn.count([])).toBe(0);
    expect(TaskColumn.remaining([])).toBe(0);
  });

  it("never reports a negative remainder when tasks were deleted behind the count", () => {
    expect(TaskColumn.remaining([pageOf(1, ["a", "b"], 1)])).toBe(0);
  });
});

describe("TaskColumn.moreLabel", () => {
  const idle = { isFetchingNextPage: false, isFetchNextPageError: false };

  it("names the number still hidden and the column", () => {
    expect(TaskColumn.moreLabel(7, "To do", idle)).toBe("Show 7 more in To do");
  });

  it("says it is loading, also when retrying after a failure", () => {
    expect(TaskColumn.moreLabel(7, "Done", { isFetchingNextPage: true, isFetchNextPageError: false })).toBe(
      "Loading more in Done…",
    );
    expect(TaskColumn.moreLabel(7, "Done", { isFetchingNextPage: true, isFetchNextPageError: true })).toBe(
      "Loading more in Done…",
    );
  });

  it("says the load failed", () => {
    expect(TaskColumn.moreLabel(7, "In progress", { isFetchingNextPage: false, isFetchNextPageError: true })).toBe(
      "Could not load more in In progress — try again",
    );
  });
});
