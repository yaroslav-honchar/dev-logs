import { describe, expect, it } from "vitest";

import { TaskModalLevel } from "./task-modal-level";

describe("TaskModalLevel.wantsSubtasks", () => {
  it("skips the subtasks of a task the opener knows to be a subtask", () => {
    expect(TaskModalLevel.wantsSubtasks({ id: "a", isSubtask: true }, "a")).toBe(false);
  });

  it("asks for them for a task known to be top-level", () => {
    expect(TaskModalLevel.wantsSubtasks({ id: "a", isSubtask: false }, "a")).toBe(true);
  });

  it("asks for them when nothing is known: a shared link, a reload", () => {
    expect(TaskModalLevel.wantsSubtasks(null, "a")).toBe(true);
  });

  it("ignores a hint about another task", () => {
    expect(TaskModalLevel.wantsSubtasks({ id: "b", isSubtask: true }, "a")).toBe(true);
  });
});
