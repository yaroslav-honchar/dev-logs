import type { Task } from "@packages/contract";

import { describe, expect, it } from "vitest";

import { TaskCardEdit, type TaskCardAttempt, type TaskCardOutcome } from "./task-card-edit";

const ID = "0190f0a0-0000-7000-8000-000000000010";

const TASK = {
  id: ID,
  status: "todo",
  priority: "medium",
  assignee: null,
  updatedAt: "2026-11-30T10:00:00.000Z",
} as Task;

const ATTEMPT: TaskCardAttempt = {
  request: { params: { id: ID }, body: { status: "done" } },
  basedOn: TASK.updatedAt,
};

const failed = (outcome: Partial<TaskCardOutcome> = {}): TaskCardOutcome => ({
  isPending: false,
  isError: false,
  data: { ok: false, error: { code: "UNAVAILABLE", message: "x" } },
  variables: ATTEMPT,
  ...outcome,
});

describe("TaskCardEdit.attempt", () => {
  it("sends only the picked field, made against the task's updatedAt", () => {
    expect(TaskCardEdit.attempt(TASK, { field: "status", value: "done" }, false)).toEqual(ATTEMPT);
  });

  it("ignores a choice made while a change is saved", () => {
    expect(TaskCardEdit.attempt(TASK, { field: "status", value: "done" }, true)).toBeUndefined();
  });

  it("sends nothing when the choice equals the shown value", () => {
    expect(TaskCardEdit.attempt(TASK, { field: "status", value: "todo" }, false)).toBeUndefined();
  });
});

describe("TaskCardEdit.retry", () => {
  it("repeats the same change", () => {
    expect(TaskCardEdit.retry(failed())).toBe(ATTEMPT);
  });

  it("does nothing while a change is saved or before any change", () => {
    expect(TaskCardEdit.retry(failed({ isPending: true }))).toBeUndefined();
    expect(TaskCardEdit.retry({ isPending: false, isError: false })).toBeUndefined();
  });
});

describe("TaskCardEdit.notice", () => {
  it("shows a failure with a retry while the task is as it was", () => {
    expect(TaskCardEdit.notice(failed(), TASK)).toMatchObject({ canRetry: true });
  });

  it("shows nothing before a change, while saving and after a success", () => {
    expect(TaskCardEdit.notice({ isPending: false, isError: false }, TASK)).toBeUndefined();
    expect(TaskCardEdit.notice(failed({ isPending: true }), TASK)).toBeUndefined();
    expect(TaskCardEdit.notice(failed({ data: { ok: true, data: null } }), TASK)).toBeUndefined();
  });

  it("treats a thrown action as a failure with a retry", () => {
    expect(TaskCardEdit.notice(failed({ isError: true, data: undefined }), TASK)).toMatchObject({ canRetry: true });
  });

  it("offers no retry when the task is gone", () => {
    const gone = failed({ data: { ok: false, error: { code: "NOT_FOUND", message: "x" } } });

    expect(TaskCardEdit.notice(gone, TASK)).toMatchObject({ canRetry: false });
  });

  it("hides the failure once the task's data changed", () => {
    expect(TaskCardEdit.notice(failed(), { ...TASK, updatedAt: "2026-11-30T10:05:00.000Z" })).toBeUndefined();
  });
});
