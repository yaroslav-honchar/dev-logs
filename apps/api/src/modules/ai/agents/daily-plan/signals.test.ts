import type { Task } from "@packages/contract";

import { describe, expect, it } from "vitest";

import { computeSignals } from "./signals";

const NOW = new Date("2026-03-11T12:00:00.000Z");

const task = (overrides: Partial<Task> = {}): Task => ({
  id: "0198f2f0-4b5a-7c3e-8f10-000000000001",
  title: "Title",
  description: "",
  status: "todo",
  priority: "high",
  estimateMinutes: null,
  parent: null,
  assignee: null,
  subtaskCount: 0,
  subtaskDoneCount: 0,
  createdAt: "2026-03-01T12:00:00.000Z",
  updatedAt: "2026-03-08T12:00:00.000Z",
  ...overrides,
});

describe("computeSignals (AC-BE-10)", () => {
  it("computes whole days of age and since the last update from the saved times", () => {
    expect(computeSignals(task(), NOW)).toEqual({
      priority: "high",
      status: "todo",
      ageDays: 10,
      daysSinceUpdate: 3,
      estimateMinutes: null,
      isSubtask: false,
    });
  });

  it("rounds down to whole days and never goes below 0", () => {
    const signals = computeSignals(task({ createdAt: "2026-03-10T12:00:01.000Z", updatedAt: "2026-03-12T00:00:00.000Z" }), NOW);

    expect(signals).toMatchObject({ ageDays: 0, daysSinceUpdate: 0 });
  });

  it("carries the estimate and marks a subtask", () => {
    const signals = computeSignals(task({ estimateMinutes: 90, parent: { id: "p", title: "Parent" } }), NOW);

    expect(signals).toMatchObject({ estimateMinutes: 90, isSubtask: true });
  });
});
