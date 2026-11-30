import { PAGINATION_MAX_PER_PAGE } from "@packages/contract";
import { describe, expect, it } from "vitest";

import { taskKeys } from "../model";
import { TaskSubtasksQuery } from "./task-subtasks-query";

describe("TaskSubtasksQuery", () => {
  it("asks for one page of the parent's tasks, oldest first", () => {
    expect(TaskSubtasksQuery.toInput("0190f0a0-0000-7000-8000-000000000010")).toMatchObject({
      parentId: "0190f0a0-0000-7000-8000-000000000010",
      perPage: PAGINATION_MAX_PER_PAGE,
      sortKey: "createdAt",
      sortOrder: "asc",
    });
  });

  it("builds the request the browser sends from the same record", () => {
    const params = new URLSearchParams(TaskSubtasksQuery.toQuery("0190f0a0-0000-7000-8000-000000000010"));

    expect(Object.fromEntries(params)).toEqual(TaskSubtasksQuery.record("0190f0a0-0000-7000-8000-000000000010"));
  });

  it("keys the query under the lists, one key per parent", () => {
    const key = TaskSubtasksQuery.key("0190f0a0-0000-7000-8000-000000000010");

    expect(key.slice(0, 2)).toEqual(taskKeys.lists());
    expect(key).not.toEqual(TaskSubtasksQuery.key("0190f0a0-0000-7000-8000-000000000011"));
  });

  it("notes a cut-short list only when the page holds fewer subtasks than the count", () => {
    expect(TaskSubtasksQuery.truncationNote(100, 130)).toBe("Showing the first 100 of 130 subtasks.");
    expect(TaskSubtasksQuery.truncationNote(100, 100)).toBeUndefined();
    expect(TaskSubtasksQuery.truncationNote(0, 0)).toBeUndefined();
  });
});
