import { describe, expect, it } from "vitest";

import { createBffFailure } from "../../../shared/bff";
import { TASK_CREATE_TOO_DEEP, TASK_CREATE_UNREADABLE } from "../config/task-create.constants";
import { TaskCreateOutcome } from "./task-create-outcome";

const TASK = {
  kind: "created",
  task: {
    id: "0190f0a0-0000-7000-8000-000000000001",
    title: "Write",
    description: "",
    status: "todo",
    priority: "medium",
    assignee: null,
    parent: null,
    estimateMinutes: null,
    subtaskCount: 0,
    subtaskDoneCount: 0,
    createdAt: "2026-11-30T10:00:00.000Z",
    updatedAt: "2026-11-30T10:00:00.000Z",
  },
} as const;

describe("TaskCreateOutcome", () => {
  it("counts only a created reply as saved", () => {
    expect(TaskCreateOutcome.isCreated({ ok: true, data: TASK })).toBe(true);
    expect(TaskCreateOutcome.isCreated({ ok: true, data: { kind: "too-deep" } })).toBe(false);
    expect(TaskCreateOutcome.isCreated({ ok: false, error: createBffFailure("INTERNAL") })).toBe(false);
  });

  it("explains a subtask under a subtask in words", () => {
    const error = TaskCreateOutcome.error({ data: { ok: true, data: { kind: "too-deep" } }, isError: false }, "gone");

    expect(error).toBe(TASK_CREATE_TOO_DEEP);
  });

  it("uses the not-found text of the action, and nothing after a save", () => {
    const failed = { ok: false, error: createBffFailure("NOT_FOUND") } as const;

    expect(TaskCreateOutcome.error({ data: failed, isError: false }, "gone")).toBe("gone");
    expect(TaskCreateOutcome.error({ data: { ok: true, data: TASK }, isError: false }, "gone")).toBeUndefined();
  });

  it("says the task may exist for an unreadable reply, and refreshes the data without closing the form", () => {
    const unreadable = { ok: true, data: { kind: "unreadable" } } as const;

    expect(TaskCreateOutcome.error({ data: unreadable, isError: false }, "gone")).toBe(TASK_CREATE_UNREADABLE);
    expect(TaskCreateOutcome.isCreated(unreadable)).toBe(false);
    expect(TaskCreateOutcome.mayHaveChanged(unreadable)).toBe(true);
  });

  it("refreshes nothing after a refusal", () => {
    expect(TaskCreateOutcome.mayHaveChanged({ ok: true, data: { kind: "too-deep" } })).toBe(false);
    expect(TaskCreateOutcome.mayHaveChanged({ ok: false, error: createBffFailure("UNAVAILABLE") })).toBe(false);
    expect(TaskCreateOutcome.mayHaveChanged({ ok: true, data: TASK })).toBe(true);
  });
});
