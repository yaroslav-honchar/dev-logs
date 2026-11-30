import { describe, expect, it } from "vitest";

import { TaskModalProgress } from "./task-modal-progress";

describe("TaskModalProgress.percent", () => {
  it.each([
    [2, 3, 67],
    [0, 3, 0],
    [3, 3, 100],
    [1, 8, 13],
  ])("%i of %i is %i percent", (done, total, percent) => {
    expect(TaskModalProgress.percent(done, total)).toBe(percent);
  });

  it("is 0 without subtasks and never leaves 0..100", () => {
    expect(TaskModalProgress.percent(0, 0)).toBe(0);
    expect(TaskModalProgress.percent(5, 3)).toBe(100);
    expect(TaskModalProgress.percent(-1, 3)).toBe(0);
  });
});
