import type { Task } from "@packages/contract";

import { taskUpdateInputSchema } from "@packages/contract";
import { describe, expect, it } from "vitest";

import { TaskChanges } from "./task-change";

const ID = "0190f0a0-0000-7000-8000-000000000010";
const MEMBER_ID = "0190f0a0-0000-7000-8000-000000000001";
const OTHER_MEMBER_ID = "0190f0a0-0000-7000-8000-000000000002";

const TASK: Task = {
  id: ID,
  title: "Write docs",
  description: "",
  status: "todo",
  priority: "medium",
  parent: null,
  assignee: { id: MEMBER_ID, name: "Anna" },
  estimateMinutes: null,
  subtaskCount: 0,
  subtaskDoneCount: 0,
  createdAt: "2026-11-30T10:00:00.000Z",
  updatedAt: "2026-11-30T10:00:00.000Z",
};

describe("TaskChanges.toBody", () => {
  it("sends only the changed field", () => {
    expect(TaskChanges.toBody(TASK, { field: "status", value: "in-progress" })).toEqual({ status: "in-progress" });
    expect(TaskChanges.toBody(TASK, { field: "priority", value: "high" })).toEqual({ priority: "high" });
    expect(TaskChanges.toBody(TASK, { field: "assigneeId", value: OTHER_MEMBER_ID })).toEqual({ assigneeId: OTHER_MEMBER_ID });
  });

  it("sends nothing when the chosen value is the one shown", () => {
    expect(TaskChanges.toBody(TASK, { field: "status", value: "todo" })).toBeUndefined();
    expect(TaskChanges.toBody(TASK, { field: "priority", value: "medium" })).toBeUndefined();
    expect(TaskChanges.toBody(TASK, { field: "assigneeId", value: MEMBER_ID })).toBeUndefined();
  });

  it("clears the assignee with null and treats no assignee as the shown value", () => {
    expect(TaskChanges.toBody(TASK, { field: "assigneeId", value: null })).toEqual({ assigneeId: null });
    expect(TaskChanges.toBody({ ...TASK, assignee: null }, { field: "assigneeId", value: null })).toBeUndefined();
  });

  it("builds a body the contract accepts", () => {
    const body = TaskChanges.toBody(TASK, { field: "assigneeId", value: null });

    expect(taskUpdateInputSchema.safeParse({ params: { id: ID }, body }).success).toBe(true);
  });
});
