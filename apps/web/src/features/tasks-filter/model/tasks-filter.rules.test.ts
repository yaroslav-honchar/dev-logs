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
    ["period", { period: "7" }],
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

  it("clears the period too: back to 30 days", () => {
    expect(TasksFilterRules.clear({ ...TASK_LIST_DEFAULT_OPTIONS, period: "all" }).period).toBe("30");
  });

  it("resets status, assignee, sort and period but keeps the search text", () => {
    const options = TasksFilterRules.resetViewOptions({
      ...onPageThree,
      assignee: "mine",
      search: "login",
      sortKey: "priority",
      period: "90",
    });

    expect(options).toEqual({ ...TASK_LIST_DEFAULT_OPTIONS, search: "login" });
  });

  describe("chips", () => {
    it("has none for the defaults, whatever the sort, search and page", () => {
      const options = { ...TASK_LIST_DEFAULT_OPTIONS, page: 2, sortKey: "priority", search: "x" } as const;

      expect(TasksFilterRules.chips(options)).toEqual([]);
    });

    it("has one per option that differs: status, assignee, period in this order", () => {
      const options = { ...TASK_LIST_DEFAULT_OPTIONS, status: "done", assignee: "unassigned", period: "7" } as const;

      expect(TasksFilterRules.chips(options)).toEqual(["status", "assignee", "period"]);
    });

    it("shows no status chip where the status cannot be chosen (the board), the others stay", () => {
      const options = { ...TASK_LIST_DEFAULT_OPTIONS, status: "done", assignee: "mine" } as const;

      expect(TasksFilterRules.chips(options, false)).toEqual(["assignee"]);
      expect(TasksFilterRules.chips(options)).toEqual(["status", "assignee"]);
    });

    it("counts the period all as a chip, the default 30 days as none", () => {
      expect(TasksFilterRules.chips({ ...TASK_LIST_DEFAULT_OPTIONS, period: "all" })).toEqual(["period"]);
      expect(TasksFilterRules.chips({ ...TASK_LIST_DEFAULT_OPTIONS, period: "30" })).toEqual([]);
    });

    it.each([
      ["status", { status: undefined }],
      ["assignee", { assignee: undefined }],
      ["period", { period: "30" }],
    ] as const)("removes the %s chip: that option back to default, page 1, the rest kept", (id, expected) => {
      const options: TaskListOptions = {
        ...onPageThree,
        assignee: "mine",
        period: "7",
        search: "login",
        sortKey: "priority",
      };

      const next = TasksFilterRules.removeChip(options, id);

      expect(next).toMatchObject({ ...expected, page: 1, search: "login", sortKey: "priority" });
      expect(TasksFilterRules.chips(next)).not.toContain(id);
    });
  });

  describe("emptyKind", () => {
    it("says a page past the end first", () => {
      expect(TasksFilterRules.emptyKind({ ...TASK_LIST_DEFAULT_OPTIONS, page: 2, status: "done" })).toBe("page");
    });

    it("says filters when a filter is on, also with a period", () => {
      expect(TasksFilterRules.emptyKind({ ...TASK_LIST_DEFAULT_OPTIONS, status: "done" })).toBe("filters");
      expect(TasksFilterRules.emptyKind({ ...TASK_LIST_DEFAULT_OPTIONS, search: "x", period: "7" })).toBe("filters");
    });

    it("says period when only a period limits the list, the default included", () => {
      expect(TasksFilterRules.emptyKind(TASK_LIST_DEFAULT_OPTIONS)).toBe("period");
      expect(TasksFilterRules.emptyKind({ ...TASK_LIST_DEFAULT_OPTIONS, period: "90" })).toBe("period");
    });

    it("says nothing of a page for the board: a status in the address is not a filter there", () => {
      expect(TasksFilterRules.resultEmptyKind({ ...TASK_LIST_DEFAULT_OPTIONS, page: 3 })).toBe("period");
      expect(TasksFilterRules.resultEmptyKind({ ...TASK_LIST_DEFAULT_OPTIONS, search: "x" })).toBe("filters");
    });

    it("says none for the period all without filters: there are no tasks", () => {
      expect(TasksFilterRules.emptyKind({ ...TASK_LIST_DEFAULT_OPTIONS, period: "all" })).toBe("none");
    });
  });
});
