import { describe, expect, it } from "vitest";

import { TaskDecomposeGuard } from "./task-decompose-guard";

describe("TaskDecomposeGuard", () => {
  it("lets one request start and refuses a second until the first is answered", () => {
    const guard = new TaskDecomposeGuard();
    const token = guard.begin();

    expect(token).toBeDefined();
    expect(guard.begin()).toBeUndefined();
    expect(guard.finish(token ?? -1)).toBe(true);
    expect(guard.begin()).toBeDefined();
  });

  it("drops the answer of a cancelled request and does not let it finish a newer one", () => {
    const guard = new TaskDecomposeGuard();
    const oldToken = guard.begin() ?? -1;

    guard.cancel();
    const newToken = guard.begin() ?? -1;

    expect(guard.finish(oldToken)).toBe(false);
    expect(guard.begin()).toBeUndefined();
    expect(guard.finish(newToken)).toBe(true);
  });
});
