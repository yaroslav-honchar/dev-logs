import { describe, expect, it } from "vitest";

import {
  TASK_DECOMPOSE_FAILURE_MESSAGES,
  TASK_SUBTASKS_CREATE_FAILURE_MESSAGES,
} from "../config/task-decompose.constants";
import { TaskDecomposeOutcomes, TaskSubtasksCreateOutcomes } from "./task-decompose-outcome";

const fail = (code: string) => ({ ok: false as const, error: { code, message: "raw text" } }) as never;

describe("TaskDecomposeOutcomes.fromResult", () => {
  it("passes a reply through and maps BFF codes", () => {
    expect(TaskDecomposeOutcomes.fromResult({ ok: true, data: { kind: "unavailable" } })).toEqual({ kind: "unavailable" });
    expect(TaskDecomposeOutcomes.fromResult(fail("NOT_FOUND"))).toEqual({ kind: "not-found" });
    expect(TaskDecomposeOutcomes.fromResult(fail("TOO_MANY_REQUESTS"))).toEqual({ kind: "rate-limited" });
    expect(TaskDecomposeOutcomes.fromResult(fail("BAD_REQUEST"))).toEqual({ kind: "validation" });
    expect(TaskDecomposeOutcomes.fromResult(fail("UNAVAILABLE"))).toEqual({ kind: "failed" });
    expect(TaskDecomposeOutcomes.fromResult(fail("SOMETHING_ELSE"))).toEqual({ kind: "failed" });
  });

  it("has a plain message for every failure, never a code", () => {
    for (const message of Object.values(TASK_DECOMPOSE_FAILURE_MESSAGES)) {
      expect(message).not.toMatch(/[A-Z]{2,}_[A-Z_]+|\b50\d\b|\b40\d\b/);
    }

    expect(TaskDecomposeOutcomes.message("unavailable")).toMatch(/^AI unavailable/);
  });
});

describe("TaskSubtasksCreateOutcomes", () => {
  it("maps BFF codes and treats unreachable as the generic failure", () => {
    expect(TaskSubtasksCreateOutcomes.fromResult({ ok: true, data: { kind: "created" } })).toEqual({ kind: "created" });
    expect(TaskSubtasksCreateOutcomes.fromResult(fail("NOT_FOUND"))).toEqual({ kind: "not-found" });
    expect(TaskSubtasksCreateOutcomes.fromResult(fail("TOO_MANY_REQUESTS"))).toEqual({ kind: "rate-limited" });
    expect(TaskSubtasksCreateOutcomes.fromResult(fail("BAD_REQUEST"))).toEqual({ kind: "validation" });
    expect(TaskSubtasksCreateOutcomes.fromResult(fail("UNAVAILABLE"))).toEqual({ kind: "failed" });
  });

  it("refreshes only when subtasks may exist", () => {
    expect(TaskSubtasksCreateOutcomes.mayHaveChanged({ kind: "created" })).toBe(true);
    expect(TaskSubtasksCreateOutcomes.mayHaveChanged({ kind: "unreadable" })).toBe(true);
    expect(TaskSubtasksCreateOutcomes.mayHaveChanged({ kind: "validation" })).toBe(false);
    expect(TaskSubtasksCreateOutcomes.mayHaveChanged({ kind: "failed" })).toBe(false);
  });

  it("has a message for every failure", () => {
    expect(Object.keys(TASK_SUBTASKS_CREATE_FAILURE_MESSAGES).sort()).toEqual(
      ["failed", "not-found", "rate-limited", "subtask-depth", "unreadable", "validation"],
    );
  });
});
