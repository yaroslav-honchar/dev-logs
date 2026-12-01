import { describe, expect, it } from "vitest";

import { TaskImproveGuard } from "./task-improve-guard";

describe("TaskImproveGuard", () => {
  it("lets one request start and refuses a second until the first is answered (double click)", () => {
    const guard = new TaskImproveGuard();
    const token = guard.begin();

    expect(token).toBeDefined();
    expect(guard.begin()).toBeUndefined();
    expect(guard.finish(token ?? -1)).toBe(true);
    expect(guard.begin()).toBeDefined();
  });

  it("drops the answer of a request cancelled by closing the form", () => {
    const guard = new TaskImproveGuard();
    const token = guard.begin() ?? -1;

    guard.cancel();

    expect(guard.finish(token)).toBe(false);
  });

  it("does not let an old answer finish a newer request", () => {
    const guard = new TaskImproveGuard();
    const oldToken = guard.begin() ?? -1;

    guard.cancel();
    const newToken = guard.begin() ?? -1;

    expect(guard.finish(oldToken)).toBe(false);
    expect(guard.begin()).toBeUndefined();
    expect(guard.finish(newToken)).toBe(true);
  });
});
