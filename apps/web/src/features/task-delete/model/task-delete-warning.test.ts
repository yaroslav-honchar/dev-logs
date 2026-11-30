import { describe, expect, it } from "vitest";

import { TaskDeleteWarning } from "./task-delete-warning";

describe("TaskDeleteWarning.subtasks", () => {
  it("says only that it cannot be undone for a task without subtasks", () => {
    expect(TaskDeleteWarning.subtasks(0)).toBe("This cannot be undone.");
  });

  it("names the number of subtasks that are deleted too", () => {
    expect(TaskDeleteWarning.subtasks(1)).toContain("1 subtask will be deleted too");
    expect(TaskDeleteWarning.subtasks(2)).toContain("2 subtasks will be deleted too");
  });
});
