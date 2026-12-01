import type { Member, Task, TaskListInput } from "@packages/contract";

import { taskListInputSchema } from "@packages/contract";
import { beforeEach, describe, expect, it } from "vitest";

import type { NewTask, TaskChanges, TasksListQuery, TasksListResult } from "./tasks.types";

import { NotFoundError } from "../../shared/errors/not-found.error";
import { type MembersService } from "../members";
import { SubtaskDepthError } from "./tasks.errors";
import { type TasksRepository } from "./tasks.repository";
import { TasksService } from "./tasks.service";

// A class with private members cannot be `implements`-ed, so the fake implements its public shape.
class FakeTasksRepository implements Pick<TasksRepository, keyof TasksRepository> {
  readonly tasks = new Map<string, NewTask>();
  listQuery: TasksListQuery | undefined;
  listResult: TasksListResult = { items: [], itemCount: 0 };

  list(query: TasksListQuery): Promise<TasksListResult> {
    this.listQuery = query;
    return Promise.resolve(this.listResult);
  }

  create(task: NewTask): Promise<Task> {
    this.tasks.set(task.id, task);
    return Promise.resolve(this.read(task));
  }

  // The real one is one transaction; here a failing item leaves nothing behind.
  createMany(newTasks: NewTask[]): Promise<Task[]> {
    const ids = newTasks.map((task) => task.id);
    if (new Set(ids).size !== ids.length) return Promise.reject(new Error("storage failure"));

    return Promise.all(newTasks.map((task) => this.create(task)));
  }

  findById(id: string): Promise<Task | undefined> {
    const task = this.tasks.get(id);
    return Promise.resolve(task && this.read(task));
  }

  update(id: string, changes: TaskChanges): Promise<Task | undefined> {
    const task = this.tasks.get(id);
    if (!task) return Promise.resolve(undefined);

    const definedChanges = Object.fromEntries(Object.entries(changes).filter(([, value]) => value !== undefined));
    const updated = { ...task, ...definedChanges };

    this.tasks.set(id, updated);

    return Promise.resolve(this.read(updated));
  }

  openQuery: { assigneeId: string; limit: number } | undefined;
  openResult: TasksListResult = { items: [], itemCount: 0 };

  listOpenByAssignee(assigneeId: string, limit: number): Promise<TasksListResult> {
    this.openQuery = { assigneeId, limit };
    return Promise.resolve(this.openResult);
  }

  delete(id: string): Promise<boolean> {
    for (const task of this.tasks.values()) {
      if (task.parentId === id) this.tasks.delete(task.id);
    }

    return Promise.resolve(this.tasks.delete(id));
  }

  // The join of the real repository: the parent's title and the member's name are looked up, never stored.
  private read({ parentId, assigneeId, ...task }: NewTask): Task {
    const parent = parentId === null ? undefined : this.tasks.get(parentId);

    return {
      ...task,
      parent: parent ? { id: parent.id, title: parent.title } : null,
      assignee: assigneeId === null ? null : { id: assigneeId, name: `Member ${assigneeId}` },
      subtaskCount: [...this.tasks.values()].filter((other) => other.parentId === task.id).length,
      subtaskDoneCount: [...this.tasks.values()].filter((other) => other.parentId === task.id && other.status === "done")
        .length,
    };
  }
}

// The members module's public service, faked: only `get` is used by the tasks service.
class FakeMembersService implements Pick<MembersService, "get"> {
  readonly members = new Map<string, Member>();

  get(id: string): Promise<Member> {
    const member = this.members.get(id);
    return member ? Promise.resolve(member) : Promise.reject(new NotFoundError("Member"));
  }
}

const UNKNOWN_ID = "01990000-0000-7000-8000-000000000000";
const ANNA_ID = "01990000-0000-7000-8000-0000000000a1";
const BORIS_ID = "01990000-0000-7000-8000-0000000000b2";
const START = new Date("2026-01-01T10:00:00.000Z");

describe("TasksService", () => {
  let repository: FakeTasksRepository;
  let membersService: FakeMembersService;
  let now: Date;
  let service: TasksService;

  const createInput = { title: "Write tests", status: "todo", priority: "medium" } as const;

  beforeEach(() => {
    repository = new FakeTasksRepository();
    now = START;
    membersService = new FakeMembersService();
    for (const [id, name] of [[ANNA_ID, "Anna"], [BORIS_ID, "Boris"]] as const) {
      membersService.members.set(id, { id, name, createdAt: START.toISOString() });
    }
    service = new TasksService(
      repository as unknown as TasksRepository,
      { now: () => now },
      membersService as unknown as MembersService,
    );
  });

  describe("create", () => {
    it("creates a task with a server-made id and the clock's dates", async () => {
      const task = await service.create({ ...createInput, description: "Cover the service", priority: "high" });

      expect(task.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[0-9a-f]{4}-[0-9a-f]{12}$/);
      expect(task).toMatchObject({
        title: "Write tests",
        description: "Cover the service",
        status: "todo",
        priority: "high",
        parent: null,
        assignee: null,
        subtaskCount: 0,
        subtaskDoneCount: 0,
        createdAt: START.toISOString(),
        updatedAt: START.toISOString(),
      });
      expect(await service.get(task.id)).toEqual(task);
    });

    it("stores a missing description as an empty string", async () => {
      const task = await service.create(createInput);

      expect(task.description).toBe("");
    });

    it("gives every task its own id", async () => {
      const first = await service.create(createInput);
      const second = await service.create(createInput);

      expect(first.id).not.toBe(second.id);
    });

    it("accepts an explicit null assignee as no assignee", async () => {
      const task = await service.create({ ...createInput, assigneeId: null });

      expect(task.assignee).toBeNull();
    });

    it("creates a task with an assignee, and a task without one shows none", async () => {
      const assigned = await service.create({ ...createInput, assigneeId: ANNA_ID });
      const unassigned = await service.create(createInput);

      expect(assigned.assignee?.id).toBe(ANNA_ID);
      expect((await service.get(assigned.id)).assignee?.id).toBe(ANNA_ID);
      expect(unassigned.assignee).toBeNull();
    });

    it("throws not found that names the member for an unknown assignee and creates nothing", async () => {
      await expect(service.create({ ...createInput, assigneeId: UNKNOWN_ID })).rejects.toThrow(
        new NotFoundError("Member"),
      );
      expect(repository.tasks.size).toBe(0);
    });
  });

  describe("blocked status and estimate", () => {
    it("creates a blocked task and changes a task to blocked and back", async () => {
      const blocked = await service.create({ ...createInput, status: "blocked" });
      const other = await service.create(createInput);

      expect((await service.get(blocked.id)).status).toBe("blocked");
      expect((await service.update(other.id, { status: "blocked" })).status).toBe("blocked");
      expect((await service.update(other.id, { status: "in-progress" })).status).toBe("in-progress");
      expect((await service.get(other.id)).status).toBe("in-progress");
    });

    it("creates with an estimate, with null and without one", async () => {
      const task = await service.create({ ...createInput, estimateMinutes: 720 });
      const subtask = await service.create({ ...createInput, parentId: task.id, estimateMinutes: 30 });
      const withNull = await service.create({ ...createInput, estimateMinutes: null });
      const without = await service.create(createInput);

      const estimates = [task, subtask, withNull, without].map((created) => created.estimateMinutes);

      expect(estimates).toEqual([720, 30, null, null]);
      expect((await service.get(task.id)).estimateMinutes).toBe(720);
    });

    it("sets, changes and clears the estimate", async () => {
      const task = await service.create(createInput);

      expect((await service.update(task.id, { estimateMinutes: 90 })).estimateMinutes).toBe(90);
      expect((await service.update(task.id, { estimateMinutes: 2400 })).estimateMinutes).toBe(2400);
      expect((await service.update(task.id, { estimateMinutes: null })).estimateMinutes).toBeNull();
      expect((await service.get(task.id)).estimateMinutes).toBeNull();
    });

    it("keeps the estimate when other fields change", async () => {
      const task = await service.create({ ...createInput, estimateMinutes: 480 });

      await service.update(task.id, { title: "Other" });
      await service.update(task.id, { status: "blocked" });
      await service.update(task.id, { priority: "high" });

      expect((await service.get(task.id)).estimateMinutes).toBe(480);
    });
  });

  describe("subtasks", () => {
    it("creates a subtask that shows its parent", async () => {
      const parent = await service.create(createInput);

      const subtask = await service.create({ ...createInput, title: "Sub", parentId: parent.id });

      expect(subtask).toMatchObject({ title: "Sub", parent: { id: parent.id, title: parent.title }, subtaskCount: 0 });
      expect(await service.get(subtask.id)).toEqual(subtask);
    });

    it("throws not found that names the parent for an unknown parent and creates nothing", async () => {
      await expect(service.create({ ...createInput, parentId: UNKNOWN_ID })).rejects.toThrow(
        new NotFoundError("Parent task"),
      );
      expect(repository.tasks.size).toBe(0);
    });

    it("refuses a subtask of a subtask and creates nothing more", async () => {
      const parent = await service.create(createInput);
      const subtask = await service.create({ ...createInput, parentId: parent.id });

      await expect(service.create({ ...createInput, parentId: subtask.id })).rejects.toBeInstanceOf(
        SubtaskDepthError,
      );
      expect(repository.tasks.size).toBe(2);
    });
  });

  describe("createSubtasks", () => {
    const items = [{ title: "First", description: "one" }, { title: "Second", description: "" }];

    it("creates the items in order with todo, the parent's priority and assignee, and no estimate", async () => {
      const parent = await service.create({ ...createInput, priority: "high", assigneeId: ANNA_ID, estimateMinutes: 60 });

      const subtasks = await service.createSubtasks({ params: { id: parent.id }, body: { items } });

      expect(subtasks.map((task) => [task.title, task.description])).toEqual([["First", "one"], ["Second", ""]]);
      expect(subtasks).toEqual(expect.arrayContaining([expect.objectContaining({
        status: "todo",
        priority: "high",
        assignee: { id: ANNA_ID, name: `Member ${ANNA_ID}` },
        estimateMinutes: null,
        parent: { id: parent.id, title: parent.title },
        createdAt: START.toISOString(),
      })]));
      expect(subtasks.every((task) => task.estimateMinutes === null && task.status === "todo")).toBe(true);
      expect((await service.get(parent.id)).subtaskCount).toBe(2);
    });

    it("gives no assignee when the parent has none and reads the parent's current priority", async () => {
      const parent = await service.create(createInput);
      await service.update(parent.id, { priority: "low" });

      const [subtask] = await service.createSubtasks({ params: { id: parent.id }, body: { items: [items[0]!] } });

      expect(subtask).toMatchObject({ assignee: null, priority: "low" });
    });

    it("throws not found for an unknown parent and creates nothing", async () => {
      await expect(service.createSubtasks({ params: { id: UNKNOWN_ID }, body: { items } })).rejects.toThrow(
        new NotFoundError("Parent task"),
      );
      expect(repository.tasks.size).toBe(0);
    });

    it("refuses a subtask as the parent and creates nothing more", async () => {
      const parent = await service.create(createInput);
      const subtask = await service.create({ ...createInput, parentId: parent.id });

      await expect(service.createSubtasks({ params: { id: subtask.id }, body: { items } })).rejects.toBeInstanceOf(
        SubtaskDepthError,
      );
      expect(repository.tasks.size).toBe(2);
    });
  });

  describe("subtask assignees", () => {
    it("gives each subtask its own assignee, independent of the parent's", async () => {
      const parent = await service.create({ ...createInput, assigneeId: ANNA_ID });
      const assigned = await service.create({ ...createInput, parentId: parent.id, assigneeId: BORIS_ID });
      const unassigned = await service.create({ ...createInput, parentId: parent.id });

      expect((await service.get(parent.id)).assignee?.id).toBe(ANNA_ID);
      expect(await service.get(assigned.id)).toMatchObject({ parent: { id: parent.id }, assignee: { id: BORIS_ID } });
      expect((await service.get(unassigned.id)).assignee).toBeNull();
    });

    it("refuses an unknown assignee on a subtask before creating it", async () => {
      const parent = await service.create(createInput);

      await expect(service.create({ ...createInput, parentId: parent.id, assigneeId: UNKNOWN_ID })).rejects.toThrow(
        new NotFoundError("Member"),
      );
      expect(repository.tasks.size).toBe(1);
    });
  });

  describe("get", () => {
    it("returns the stored task", async () => {
      const created = await service.create(createInput);

      expect(await service.get(created.id)).toEqual(created);
    });

    it("throws not found for an unknown id", async () => {
      await expect(service.get(UNKNOWN_ID)).rejects.toThrow(new NotFoundError("Task"));
    });
  });

  describe("getTopLevel", () => {
    it("returns a top-level task", async () => {
      const created = await service.create(createInput);

      expect(await service.getTopLevel(created.id)).toEqual(created);
    });

    it("throws not found for an unknown id and the depth error for a subtask", async () => {
      const parent = await service.create(createInput);
      const child = await service.create({ ...createInput, parentId: parent.id });

      await expect(service.getTopLevel(UNKNOWN_ID)).rejects.toThrow(new NotFoundError("Task"));
      await expect(service.getTopLevel(child.id)).rejects.toBeInstanceOf(SubtaskDepthError);
    });
  });

  describe("listSubtasks", () => {
    it("asks the repository for the direct subtasks of the parent, oldest first, in one page of the maximum size", async () => {
      repository.listResult = { items: [], itemCount: 0 };

      await service.listSubtasks("parent-id");

      expect(repository.listQuery).toMatchObject({ parentId: "parent-id", sortOrder: "asc", sortKey: "createdAt", page: 1, perPage: 100 });
    });

    it("returns the items", async () => {
      const parent = await service.create(createInput);
      const child = await service.create({ ...createInput, parentId: parent.id });
      repository.listResult = { items: [child], itemCount: 1 };

      expect(await service.listSubtasks(parent.id)).toEqual([child]);
    });
  });

  describe("update", () => {
    it("changes only the sent fields and refreshes the updated date", async () => {
      const created = await service.create({ ...createInput, description: "Keep me" });
      now = new Date("2026-01-01T10:05:00.000Z");

      const updated = await service.update(created.id, { title: "New title", status: "done" });

      expect(updated).toEqual({
        ...created,
        title: "New title",
        status: "done",
        updatedAt: "2026-01-01T10:05:00.000Z",
      });
      expect(updated.createdAt).toBe(START.toISOString());
      expect(await service.get(created.id)).toEqual(updated);
    });

    it("can set the description to an empty string", async () => {
      const created = await service.create({ ...createInput, description: "Something" });

      const updated = await service.update(created.id, { description: "" });

      expect(updated.description).toBe("");
    });

    it("changes the assignee and leaves the other fields", async () => {
      const created = await service.create({ ...createInput, description: "Keep", assigneeId: ANNA_ID });
      now = new Date("2026-01-01T10:05:00.000Z");

      const updated = await service.update(created.id, { assigneeId: BORIS_ID });

      expect(updated).toEqual({ ...created, assignee: { id: BORIS_ID, name: `Member ${BORIS_ID}` }, updatedAt: "2026-01-01T10:05:00.000Z" });
      expect(await service.get(created.id)).toEqual(updated);
    });

    it("removes the assignee with null, keeps the member and the other fields", async () => {
      const created = await service.create({ ...createInput, title: "Keep", assigneeId: ANNA_ID });

      const updated = await service.update(created.id, { assigneeId: null });

      expect(updated).toMatchObject({ title: "Keep", assignee: null });
      expect((await service.get(created.id)).assignee).toBeNull();
      expect(membersService.members.has(ANNA_ID)).toBe(true);
    });

    it("leaves the assignee alone when the update does not send one", async () => {
      const created = await service.create({ ...createInput, assigneeId: ANNA_ID });

      const updated = await service.update(created.id, { title: "Renamed" });

      expect(updated.assignee?.id).toBe(ANNA_ID);
    });

    it("throws not found that names the member for an unknown assignee and changes nothing", async () => {
      const created = await service.create({ ...createInput, assigneeId: ANNA_ID });

      await expect(service.update(created.id, { assigneeId: UNKNOWN_ID })).rejects.toThrow(new NotFoundError("Member"));
      expect(await service.get(created.id)).toEqual(created);
    });

    it("throws not found for an unknown id and creates nothing", async () => {
      await expect(service.update(UNKNOWN_ID, { title: "x" })).rejects.toBeInstanceOf(NotFoundError);
      expect(repository.tasks.size).toBe(0);
    });
  });

  describe("delete", () => {
    it("removes the task, and deleting it again is not found", async () => {
      const created = await service.create(createInput);

      await service.delete(created.id);

      await expect(service.get(created.id)).rejects.toBeInstanceOf(NotFoundError);
      await expect(service.delete(created.id)).rejects.toBeInstanceOf(NotFoundError);
    });

    it("throws not found for an unknown id and leaves other tasks", async () => {
      const created = await service.create(createInput);

      await expect(service.delete(UNKNOWN_ID)).rejects.toBeInstanceOf(NotFoundError);
      expect(await service.get(created.id)).toEqual(created);
    });
  });

  describe("list", () => {
    const parseListInput = (input: Parameters<typeof taskListInputSchema.parse>[0] = {}): TaskListInput =>
      taskListInputSchema.parse(input);

    it("returns the repository page with page meta", async () => {
      const created = await service.create(createInput);
      repository.listResult = { items: [created], itemCount: 5 };

      const page = await service.list(parseListInput({ page: 2, perPage: 2 }));

      expect(page.data).toEqual([created]);
      expect(page.meta).toEqual({
        page: 2,
        perPage: 2,
        itemCount: 5,
        pageCount: 3,
        hasPreviousPage: true,
        hasNextPage: true,
      });
    });

    it("answers an empty list with zero counts and no neighbour pages", async () => {
      const page = await service.list(parseListInput());

      expect(page.data).toEqual([]);
      expect(page.meta).toMatchObject({ itemCount: 0, pageCount: 0, hasPreviousPage: false, hasNextPage: false });
    });

    it("passes the defaults to the repository: page 1, 10 per page, newest first", async () => {
      await service.list(parseListInput());

      expect(repository.listQuery).toMatchObject({ page: 1, perPage: 10, sortKey: "createdAt", sortOrder: "desc" });
    });

    it("passes the parsed query on to the repository", async () => {
      const input = parseListInput({ assigneeId: UNKNOWN_ID, status: "done", sortKey: "priority", search: " login " });

      await service.list(input);

      expect(repository.listQuery).toEqual(input);
    });

    it("answers an unknown member with an empty list, not an error", async () => {
      const page = await service.list(parseListInput({ assigneeId: UNKNOWN_ID }));

      expect(page.data).toEqual([]);
      expect(page.meta).toMatchObject({ itemCount: 0, pageCount: 0, hasPreviousPage: false, hasNextPage: false });
    });
  });

  describe("listOpenAssigned", () => {
    it("passes the member and the limit on and returns the tasks with the count of all open tasks", async () => {
      repository.openResult = { items: [], itemCount: 130 };

      const result = await service.listOpenAssigned(ANNA_ID, 100);

      expect(repository.openQuery).toEqual({ assigneeId: ANNA_ID, limit: 100 });
      expect(result).toEqual({ tasks: [], openCount: 130 });
    });
  });
});
