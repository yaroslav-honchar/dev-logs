import { describe, expect, it } from "vitest";

import { createBffFailure } from "../../../shared/bff";
import { TASK_WRITE_FAILURE_MESSAGES } from "../config/task.labels";
import { TaskWriteFailures } from "./task-write-failure";

describe("TaskWriteFailures.message", () => {
  it("says which thing is gone for a missing one", () => {
    expect(TaskWriteFailures.message(createBffFailure("NOT_FOUND"), "The task no longer exists.")).toBe("The task no longer exists.");
  });

  it("says nothing was saved when the API cannot be reached", () => {
    expect(TaskWriteFailures.message(createBffFailure("UNAVAILABLE"), "x")).toBe(TASK_WRITE_FAILURE_MESSAGES.unavailable);
  });

  it("keeps the too-many-requests message", () => {
    const failure = createBffFailure("TOO_MANY_REQUESTS");

    expect(TaskWriteFailures.message(failure, "x")).toBe(failure.message);
  });

  it("has a message for the other failures", () => {
    expect(TaskWriteFailures.message(createBffFailure("INTERNAL"), "x")).toBe(TASK_WRITE_FAILURE_MESSAGES.internal);
    expect(TaskWriteFailures.message(createBffFailure("BAD_REQUEST"), "x")).toBe(TASK_WRITE_FAILURE_MESSAGES.badRequest);
  });

  it("reads a failed mutation, a thrown one, and none", () => {
    const failed = { data: { ok: false as const, error: createBffFailure("NOT_FOUND") }, isError: false };

    expect(TaskWriteFailures.fromMutation(failed, "Gone.")).toBe("Gone.");
    expect(TaskWriteFailures.fromMutation({ isError: true }, "Gone.")).toBe(TASK_WRITE_FAILURE_MESSAGES.unavailable);
    expect(TaskWriteFailures.fromMutation({ data: { ok: true, data: null }, isError: false }, "Gone.")).toBeUndefined();
    expect(TaskWriteFailures.fromMutation({ isError: false }, "Gone.")).toBeUndefined();
  });
});
