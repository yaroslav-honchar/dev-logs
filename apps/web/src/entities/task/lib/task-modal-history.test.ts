import { describe, expect, it } from "vitest";

import { TaskModalHistory } from "./task-modal-history";

describe("TaskModalHistory.depthOf", () => {
  it.each([null, undefined, "x", 3, {}, { taskModalDepth: "2" }, { taskModalDepth: -1 }, { taskModalDepth: 1.5 }])(
    "is 0 for %j",
    (state) => {
      expect(TaskModalHistory.depthOf(state)).toBe(0);
    },
  );

  it("reads the stored depth next to the router's own state", () => {
    expect(TaskModalHistory.depthOf({ __NA: true, taskModalDepth: 2 })).toBe(2);
  });
});

describe("TaskModalHistory.stateAfterPush", () => {
  it("counts one from a closed view", () => {
    expect(TaskModalHistory.stateAfterPush(null, false)).toEqual({ taskModalDepth: 1 });
  });

  it("counts a subtask opened over a task opened from the view", () => {
    expect(TaskModalHistory.stateAfterPush({ taskModalDepth: 1 }, true)).toEqual({ taskModalDepth: 2 });
  });

  it("counts nothing for a chain that began at an address", () => {
    expect(TaskModalHistory.stateAfterPush(null, true)).toEqual({ taskModalDepth: 0 });
    expect(TaskModalHistory.stateAfterPush({ taskModalDepth: 0 }, true)).toEqual({ taskModalDepth: 0 });
  });
});

describe("TaskModalHistory.stateAfterReplace", () => {
  it("keeps the depth of the entry it replaces", () => {
    expect(TaskModalHistory.stateAfterReplace({ taskModalDepth: 2 })).toEqual({ taskModalDepth: 2 });
    expect(TaskModalHistory.stateAfterReplace(null)).toEqual({ taskModalDepth: 0 });
  });
});
