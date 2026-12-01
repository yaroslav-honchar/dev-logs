import type { Task } from "@packages/contract";

import { taskCreateInputSchema } from "@packages/contract";
import { describe, expect, it } from "vitest";

import { TaskDrafts } from "./task-draft";

const TASK: Task = {
  id: "0190f0a0-0000-7000-8000-000000000010",
  title: "Write docs",
  description: "First line\nSecond line",
  status: "in-progress",
  priority: "high",
  parent: null,
  assignee: { id: "0190f0a0-0000-7000-8000-000000000001", name: "Anna" },
  estimateMinutes: null,
  subtaskCount: 0,
  subtaskDoneCount: 0,
  createdAt: "2026-11-30T10:00:00.000Z",
  updatedAt: "2026-11-30T10:00:00.000Z",
};

describe("TaskDrafts", () => {
  it("keeps only the id of the assignee, not the name", () => {
    expect(TaskDrafts.from(TASK).assigneeId).toBe(TASK.assignee?.id);
    expect(TaskDrafts.from({ ...TASK, assignee: null }).assigneeId).toBeNull();
  });

  it("presets the status of the column it was started from, the rest stays default", () => {
    expect(TaskDrafts.empty("in-progress")).toEqual({
      title: "",
      description: "",
      status: "in-progress",
      priority: "medium",
      assigneeId: null,
      estimate: "",
    });
    expect(TaskDrafts.empty(undefined).status).toBe("todo");
  });

  it("starts empty as todo, medium and unassigned", () => {
    expect(TaskDrafts.empty()).toEqual({ title: "", description: "", status: "todo", priority: "medium", assigneeId: null, estimate: "" });
  });

  it("makes a create request with null for no assignee, accepted by the contract", () => {
    const request = TaskDrafts.toCreateRequest({ ...TaskDrafts.empty(), title: "Only a title" });

    expect(request.assigneeId).toBeNull();
    expect(taskCreateInputSchema.parse(request)).toMatchObject({ title: "Only a title", status: "todo", priority: "medium", assigneeId: null, estimateMinutes: null });
  });

  it("puts the chosen assignee's id and a parent into the create request", () => {
    const request = TaskDrafts.toCreateRequest({ ...TaskDrafts.from(TASK) }, "parent-id");

    expect(request).toMatchObject({ assigneeId: TASK.assignee?.id, parentId: "parent-id", description: TASK.description });
  });

  it("sends no update when nothing changed, ignoring spaces around the title", () => {
    expect(TaskDrafts.toUpdateBody(TaskDrafts.from(TASK), TASK)).toBeUndefined();
    expect(TaskDrafts.toUpdateBody({ ...TaskDrafts.from(TASK), title: "  Write docs " }, TASK)).toBeUndefined();
  });

  it("sends only the changed fields, null when the assignee is removed", () => {
    const draft = { ...TaskDrafts.from(TASK), title: "New title", status: "done" as const, assigneeId: null };

    expect(TaskDrafts.toUpdateBody(draft, TASK)).toEqual({ title: "New title", status: "done", assigneeId: null });
  });

  it("sends a new assignee by id", () => {
    const otherId = "0190f0a0-0000-7000-8000-000000000002";

    const body = TaskDrafts.toUpdateBody({ ...TaskDrafts.from(TASK), assigneeId: otherId }, TASK);

    expect(body).toEqual({ assigneeId: otherId });
  });

  describe("estimate", () => {
    const task = { ...TASK, estimateMinutes: 720 };

    it("shows a stored estimate without the hours total, and nothing when there is none", () => {
      expect(TaskDrafts.from(task).estimate).toBe("1d 4h");
      expect(TaskDrafts.from(TASK).estimate).toBe("");
    });

    it("sends the typed estimate in minutes, and null when empty", () => {
      expect(TaskDrafts.toCreateRequest({ ...TaskDrafts.empty(), title: "T", estimate: "1d 4h" }).estimateMinutes).toBe(720);
      expect(TaskDrafts.toCreateRequest({ ...TaskDrafts.empty(), title: "T", estimate: "  " }).estimateMinutes).toBeNull();
    });

    it("sends only a changed estimate, and null (not an omitted field) when it is emptied", () => {
      expect(TaskDrafts.toUpdateBody(TaskDrafts.from(task), task)).toBeUndefined();
      expect(TaskDrafts.toUpdateBody({ ...TaskDrafts.from(task), estimate: "1D4H" }, task)).toBeUndefined();
      expect(TaskDrafts.toUpdateBody({ ...TaskDrafts.from(task), estimate: "2h" }, task)).toEqual({ estimateMinutes: 120 });
      expect(TaskDrafts.toUpdateBody({ ...TaskDrafts.from(task), estimate: "" }, task)).toEqual({ estimateMinutes: null });
      expect(TaskDrafts.toUpdateBody({ ...TaskDrafts.from(TASK), estimate: "" }, TASK)).toBeUndefined();
    });
  });
});

describe("TaskDrafts.withProposal", () => {
  it("replaces the title and the description and keeps every other field as typed", () => {
    const typed = { ...TaskDrafts.from(TASK), estimate: "2h" };
    const filled = TaskDrafts.withProposal(typed, { title: "New title", description: "Goal\nx" });

    expect(filled).toEqual({ ...typed, title: "New title", description: "Goal\nx" });
  });
});
