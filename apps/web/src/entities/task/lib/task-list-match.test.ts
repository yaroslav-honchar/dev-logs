import type { Task } from "@packages/contract";

import { describe, expect, it } from "vitest";

import { TaskListMatch } from "./task-list-match";
import { TASK_LIST_DEFAULT_OPTIONS, type TaskListOptions } from "./task-list-options";

const VIEWER = "0190f0a0-0000-7000-8000-000000000001";
const OTHER = "0190f0a0-0000-7000-8000-000000000002";

const TASK = {
  id: "0190f0a0-0000-7000-8000-000000000010",
  title: "Fix the Login page",
  description: "Button is hidden",
  status: "todo",
  priority: "medium",
  assignee: null,
  parent: null,
  subtaskCount: 0,
  subtaskDoneCount: 0,
  createdAt: "2026-11-30T10:00:00.000Z",
  updatedAt: "2026-11-30T10:00:00.000Z",
} as Task;

const options = (patch: Partial<TaskListOptions>): TaskListOptions => {
  return { ...TASK_LIST_DEFAULT_OPTIONS, ...patch };
};

const assignedTo = (id: string): Task => {
  return { ...TASK, assignee: { id, name: "Ann" } };
};

describe("TaskListMatch.includes", () => {
  it("includes a task when no filter is set", () => {
    expect(TaskListMatch.includes(TASK, options({}), VIEWER)).toBe(true);
  });

  it("matches the status", () => {
    expect(TaskListMatch.includes(TASK, options({ status: "todo" }), VIEWER)).toBe(true);
    expect(TaskListMatch.includes(TASK, options({ status: "done" }), VIEWER)).toBe(false);
  });

  it("matches the unassigned filter only for a task with no assignee", () => {
    expect(TaskListMatch.includes(TASK, options({ assignee: "unassigned" }), VIEWER)).toBe(true);
    expect(TaskListMatch.includes(assignedTo(VIEWER), options({ assignee: "unassigned" }), VIEWER)).toBe(false);
  });

  it("matches mine against the viewer", () => {
    expect(TaskListMatch.includes(assignedTo(VIEWER), options({ assignee: "mine" }), VIEWER)).toBe(true);
    expect(TaskListMatch.includes(assignedTo(OTHER), options({ assignee: "mine" }), VIEWER)).toBe(false);
    expect(TaskListMatch.includes(TASK, options({ assignee: "mine" }), VIEWER)).toBe(false);
  });

  it("matches a member id", () => {
    expect(TaskListMatch.includes(assignedTo(OTHER), options({ assignee: OTHER }), VIEWER)).toBe(true);
    expect(TaskListMatch.includes(assignedTo(VIEWER), options({ assignee: OTHER }), VIEWER)).toBe(false);
  });

  it("matches the search in the title or the description, ignoring case", () => {
    expect(TaskListMatch.includes(TASK, options({ search: "login" }), VIEWER)).toBe(true);
    expect(TaskListMatch.includes(TASK, options({ search: "HIDDEN" }), VIEWER)).toBe(true);
    expect(TaskListMatch.includes(TASK, options({ search: "invoice" }), VIEWER)).toBe(false);
  });

  it("needs every filter to match", () => {
    expect(TaskListMatch.includes(TASK, options({ status: "todo", search: "invoice" }), VIEWER)).toBe(false);
  });
});
