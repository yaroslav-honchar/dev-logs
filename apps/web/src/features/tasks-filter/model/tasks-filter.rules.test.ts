import { describe, expect, it } from "vitest";

import { TASK_LIST_DEFAULT_OPTIONS, type TaskListOptions } from "../../../entities/task";
import { TasksFilterRules } from "./tasks-filter.rules";

const onPageThree: TaskListOptions = { ...TASK_LIST_DEFAULT_OPTIONS, page: 3, status: "todo" };

describe("TasksFilterRules", () => {
  it.each([
    ["status", { status: "done" }],
    ["assignee", { assignee: "mine" }],
    ["sort", { sortKey: "priority", sortOrder: "asc" }],
    ["search", { search: "login" }],
  ] as const)("starts at page 1 when the %s changes", (_name, patch) => {
    expect(TasksFilterRules.change(onPageThree, patch)).toMatchObject({ ...patch, page: 1 });
  });

  it("removes a filter when it is set to nothing and keeps the others", () => {
    const options = TasksFilterRules.change({ ...onPageThree, search: "login" }, { status: undefined });

    expect(options).toMatchObject({ status: undefined, search: "login", page: 1 });
  });

  it("clears the filters, keeps the sort and starts at page 1", () => {
    const options = TasksFilterRules.clear({ ...onPageThree, assignee: "unassigned", search: "x", sortKey: "priority", sortOrder: "asc" });

    expect(options).toEqual({ ...TASK_LIST_DEFAULT_OPTIONS, sortKey: "priority", sortOrder: "asc" });
  });

  it("knows when a filter is on; sort and page are not filters", () => {
    expect(TasksFilterRules.hasFilters({ ...TASK_LIST_DEFAULT_OPTIONS, page: 2, sortKey: "priority" })).toBe(false);
    expect(TasksFilterRules.hasFilters({ ...TASK_LIST_DEFAULT_OPTIONS, assignee: "unassigned" })).toBe(true);
  });

  it("turns a blank draft into no search and trims the rest", () => {
    expect(TasksFilterRules.searchFromDraft("   ")).toBeUndefined();
    expect(TasksFilterRules.searchFromDraft("  LOGIN ")).toBe("LOGIN");
  });

  it("hints only when the draft is over 255 characters", () => {
    expect(TasksFilterRules.searchHint("a".repeat(255))).toBeUndefined();
    expect(TasksFilterRules.searchHint("a".repeat(256))).toContain("255");
  });

  it("gives every sort choice its own value", () => {
    expect(TasksFilterRules.sortValue({ sortKey: "priority", sortOrder: "desc" })).toBe("priority:desc");
  });
});
