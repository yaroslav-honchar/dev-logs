import { eq } from "drizzle-orm";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { NewTask, TasksListQuery } from "./tasks.types";

import { ConfigService } from "../../config/config.service";
import { DbAdapter } from "../../db/db.adapter";
import { members } from "../../db/schema";
import { TasksRepository } from "./tasks.repository";

const TIMESTAMP = "2026-01-01T10:00:00.000Z";

function newTask(id: string, overrides: Partial<NewTask> = {}): NewTask {
  return {
    id,
    title: id,
    description: "",
    status: "todo",
    priority: "medium",
    estimateMinutes: null,
    parentId: null,
    assigneeId: null,
    createdAt: TIMESTAMP,
    updatedAt: TIMESTAMP,
    ...overrides,
  };
}

function createdAt(minute: number): string {
  return `2026-01-01T10:${String(minute).padStart(2, "0")}:00.000Z`;
}

const defaultQuery: TasksListQuery = { page: 1, perPage: 10, sortKey: "createdAt", sortOrder: "desc" };

describe("TasksRepository", () => {
  let directory: string;
  let database: DbAdapter;
  let repository: TasksRepository;

  beforeEach(async () => {
    directory = mkdtempSync(join(tmpdir(), "devlog-tasks-repo-test-"));
    database = new DbAdapter(new ConfigService({
      OPENAI_API_KEY: "test",
      API_HOST: "127.0.0.1",
      API_PORT: "4000",
      DATABASE_PATH: join(directory, "test.db"),
    }));
    await database.migrate();
    repository = new TasksRepository(database);
  });

  afterEach(() => {
    database.close();
    rmSync(directory, { recursive: true, force: true });
  });

  async function listIds(query: Partial<TasksListQuery> = {}): Promise<string[]> {
    const { items } = await repository.list({ ...defaultQuery, ...query });
    return items.map((task) => task.id);
  }

  it("fails with the task id when the row is missing right after the insert", async () => {
    vi.spyOn(repository, "findById").mockResolvedValue(undefined);

    await expect(repository.create(newTask("lost"))).rejects.toThrow("Task lost: not found after insert");
  });

  describe("subtasks", () => {
    it("counts subtasks on the parent", async () => {
      await repository.create(newTask("parent"));
      await repository.create(newTask("first", { parentId: "parent" }));
      await repository.create(newTask("second", { parentId: "parent" }));

      expect((await repository.findById("parent"))?.subtaskCount).toBe(2);
      expect((await repository.findById("first"))?.subtaskCount).toBe(0);
    });

    it("deletes the subtasks with the parent and leaves other tasks", async () => {
      await repository.create(newTask("parent"));
      await repository.create(newTask("first", { parentId: "parent" }));
      await repository.create(newTask("second", { parentId: "parent" }));
      await repository.create(newTask("unrelated"));

      expect((await repository.list(defaultQuery)).itemCount).toBe(2);

      expect(await repository.delete("parent")).toBe(true);

      expect(await repository.findById("first")).toBeUndefined();
      expect(await repository.findById("second")).toBeUndefined();
      expect(await repository.findById("unrelated")).toBeDefined();
      expect(await repository.list(defaultQuery)).toMatchObject({ itemCount: 1 });
      expect(await listIds()).toEqual(["unrelated"]);
      expect(await repository.list({ ...defaultQuery, parentId: "parent" })).toEqual({ items: [], itemCount: 0 });
    });
  });

  describe("blocked status", () => {
    beforeEach(async () => {
      await repository.create(newTask("todo", { status: "todo", createdAt: createdAt(1) }));
      await repository.create(newTask("progress", { status: "in-progress", createdAt: createdAt(2) }));
      await repository.create(newTask("done", { status: "done", createdAt: createdAt(3) }));
      await repository.create(newTask("blocked", { status: "blocked", createdAt: createdAt(4) }));
    });

    it("filters by blocked, and no other status filter returns a blocked task", async () => {
      expect(await listIds({ status: "blocked" })).toEqual(["blocked"]);
      expect(await listIds({ status: "todo" })).toEqual(["todo"]);
      expect(await listIds({ status: "in-progress" })).toEqual(["progress"]);
      expect(await listIds({ status: "done" })).toEqual(["done"]);
    });

    it("moves a task to blocked and back to in-progress", async () => {
      await repository.update("todo", { status: "blocked", updatedAt: TIMESTAMP });

      expect((await repository.findById("todo"))?.status).toBe("blocked");

      await repository.update("todo", { status: "in-progress", updatedAt: TIMESTAMP });

      expect((await repository.findById("todo"))?.status).toBe("in-progress");
    });

    it("counts a blocked subtask as not done: 1 done of 3", async () => {
      await repository.create(newTask("sub-done", { parentId: "todo", status: "done" }));
      await repository.create(newTask("sub-blocked", { parentId: "todo", status: "blocked" }));
      await repository.create(newTask("sub-todo", { parentId: "todo", status: "todo" }));

      expect(await repository.findById("todo")).toMatchObject({ subtaskCount: 3, subtaskDoneCount: 1 });

      const { items } = await repository.list(defaultQuery);

      expect(items.find((task) => task.id === "todo")).toMatchObject({ subtaskCount: 3, subtaskDoneCount: 1 });
    });

    it("refuses a status outside the four, and stores nothing", async () => {
      await expect(repository.create(newTask("bad", { status: "waiting" as "todo" }))).rejects.toThrow();
      expect(await repository.findById("bad")).toBeUndefined();
    });
  });

  describe("estimate", () => {
    it("stores an estimate on a task and on a subtask, and none as null, on read and in the list", async () => {
      await repository.create(newTask("with", { estimateMinutes: 720 }));
      await repository.create(newTask("sub", { parentId: "with", estimateMinutes: 30 }));
      await repository.create(newTask("without"));

      expect((await repository.findById("with"))?.estimateMinutes).toBe(720);
      expect((await repository.findById("sub"))?.estimateMinutes).toBe(30);
      expect((await repository.findById("without"))?.estimateMinutes).toBeNull();

      const { items } = await repository.list(defaultQuery);
      const estimates = Object.fromEntries(items.map((task) => [task.id, task.estimateMinutes]));

      expect(estimates).toEqual({ with: 720, without: null });

      const subtasks = await repository.list({ ...defaultQuery, parentId: "with" });

      expect(subtasks.items.map((task) => task.estimateMinutes)).toEqual([30]);
    });

    it("sets, changes and clears the estimate", async () => {
      await repository.create(newTask("task"));

      for (const [estimateMinutes, expected] of [[90, 90], [2400, 2400], [null, null]] as const) {
        await repository.update("task", { estimateMinutes, updatedAt: TIMESTAMP });

        expect((await repository.findById("task"))?.estimateMinutes).toBe(expected);
        expect((await repository.list(defaultQuery)).items[0]?.estimateMinutes).toBe(expected);
      }
    });

    it("keeps the estimate when other fields change", async () => {
      await repository.create(newTask("task", { estimateMinutes: 480 }));

      await repository.update("task", { title: "New", updatedAt: TIMESTAMP });
      await repository.update("task", { status: "blocked", updatedAt: TIMESTAMP });
      await repository.update("task", { priority: "high", updatedAt: TIMESTAMP });

      expect(await repository.findById("task")).toMatchObject({ title: "New", status: "blocked", priority: "high", estimateMinutes: 480 });
    });
  });

  describe("update", () => {
    const UPDATED = "2026-01-01T11:00:00.000Z";

    beforeEach(async () => {
      await database.client
        .insert(members)
        .values({ id: "anna", name: "Anna", nameNormalized: "anna", nameLength: 4, createdAt: TIMESTAMP });
      await repository.create(
        newTask("task", { title: "Old", description: "Keep", status: "todo", priority: "low", assigneeId: "anna" }),
      );
      await repository.create(newTask("sub-a", { parentId: "task" }));
      await repository.create(newTask("sub-b", { parentId: "task" }));
    });

    it("changes only the sent fields and keeps the others and the subtask count", async () => {
      const updated = await repository.update("task", { title: "New", updatedAt: UPDATED });

      expect(updated).toEqual({
        id: "task",
        title: "New",
        description: "Keep",
        status: "todo",
        priority: "low",
        estimateMinutes: null,
        parent: null,
        assignee: { id: "anna", name: "Anna" },
        subtaskCount: 2,
        subtaskDoneCount: 0,
        createdAt: TIMESTAMP,
        updatedAt: UPDATED,
      });
      expect(await repository.findById("task")).toEqual(updated);
    });

    it("changes several fields at once", async () => {
      const updated = await repository.update("task", { status: "done", priority: "high", updatedAt: UPDATED });

      expect(updated).toMatchObject({ title: "Old", description: "Keep", status: "done", priority: "high" });
    });

    it("returns undefined for an unknown id and changes nothing", async () => {
      expect(await repository.update("missing", { title: "x", updatedAt: UPDATED })).toBeUndefined();
      expect((await repository.findById("task"))?.title).toBe("Old");
    });

    it("clears the assignee with null and keeps the member", async () => {
      const updated = await repository.update("task", { assigneeId: null, updatedAt: UPDATED });

      expect(updated).toMatchObject({ assignee: null, title: "Old", subtaskCount: 2 });
      expect(await database.client.select().from(members)).toHaveLength(1);
    });
  });

  describe("assignee and parent", () => {
    beforeEach(async () => {
      await database.client.insert(members).values([
        { id: "anna", name: "Anna", nameNormalized: "anna", nameLength: 4, createdAt: TIMESTAMP },
        { id: "boris", name: "Boris", nameNormalized: "boris", nameLength: 5, createdAt: TIMESTAMP },
      ]);
      await repository.create(newTask("parent", { title: "Old title", assigneeId: "anna", createdAt: createdAt(1) }));
      await repository.create(
        newTask("sub-boris", { title: "Sub", parentId: "parent", assigneeId: "boris", createdAt: createdAt(2) }),
      );
      await repository.create(newTask("sub-free", { parentId: "parent", createdAt: createdAt(3) }));
      await repository.create(newTask("loner", { createdAt: createdAt(4) }));
    });

    it("carries the assignee and the parent in a single task, or none", async () => {
      expect(await repository.findById("sub-boris")).toMatchObject({
        assignee: { id: "boris", name: "Boris" },
        parent: { id: "parent", title: "Old title" },
      });
      expect(await repository.findById("parent")).toMatchObject({ assignee: { id: "anna", name: "Anna" }, parent: null });
      expect(await repository.findById("loner")).toMatchObject({ assignee: null, parent: null });
      expect(await repository.findById("sub-free")).toMatchObject({ assignee: null, parent: { id: "parent" } });
    });

    it("carries them in the list of subtasks, in the list of a member and in the plain list", async () => {
      const subtasks = (await repository.list({ ...defaultQuery, parentId: "parent", sortOrder: "asc" })).items;

      expect(subtasks.map((task) => [task.id, task.assignee?.name ?? null, task.parent?.title])).toEqual([
        ["sub-boris", "Boris", "Old title"],
        ["sub-free", null, "Old title"],
      ]);

      const borisTasks = (await repository.list({ ...defaultQuery, assigneeId: "boris" })).items;

      expect(borisTasks).toHaveLength(1);
      expect(borisTasks[0]).toMatchObject({ assignee: { id: "boris", name: "Boris" }, parent: { id: "parent", title: "Old title" } });

      const plain = (await repository.list(defaultQuery)).items;

      expect(plain.map((task) => [task.id, task.assignee?.name ?? null, task.parent])).toEqual([
        ["loner", null, null],
        ["parent", "Anna", null],
      ]);
    });

    it("shows a renamed member and a retitled parent at once, and no assignee after it is cleared", async () => {
      await database.client.update(members).set({ name: "Anna Maria" }).where(eq(members.id, "anna"));
      await repository.update("parent", { title: "New title", updatedAt: TIMESTAMP });
      await repository.update("sub-boris", { assigneeId: "anna", updatedAt: TIMESTAMP });

      expect(await repository.findById("sub-boris")).toMatchObject({
        assignee: { id: "anna", name: "Anna Maria" },
        parent: { id: "parent", title: "New title" },
      });

      const listed = (await repository.list({ ...defaultQuery, parentId: "parent" })).items;

      expect(listed.map((task) => task.parent?.title)).toEqual(["New title", "New title"]);
      expect((await repository.findById("parent"))?.assignee?.name).toBe("Anna Maria");

      await repository.update("sub-boris", { assigneeId: null, updatedAt: TIMESTAMP });

      expect((await repository.findById("sub-boris"))?.assignee).toBeNull();
    });

    it("answers a list page with the same two statements however many assignees and parents it holds", async () => {
      const prepare = vi.spyOn(DatabaseSync.prototype, "prepare");
      try {
        await repository.list({ ...defaultQuery, assigneeId: "boris" });
        expect(prepare.mock.calls).toHaveLength(2);
        prepare.mockClear();
        await repository.list({ ...defaultQuery, parentId: "parent" });
        await repository.list({ ...defaultQuery, perPage: 100 });

        expect(prepare.mock.calls).toHaveLength(4);
      } finally {
        prepare.mockRestore();
      }
    });
  });

  describe("a broken link", () => {
    function insertRaw(columns: string, values: string[]): void {
      const raw = new DatabaseSync(join(directory, "test.db"), { enableForeignKeyConstraints: false });
      try {
        raw
          .prepare(`INSERT INTO tasks (id, title, description, status, priority, created_at, updated_at, ${columns})
            VALUES ('broken', 't', '', 'todo', 'medium', '${TIMESTAMP}', '${TIMESTAMP}', ${values.map(() => "?").join(", ")})`)
          .run(...values);
      } finally {
        raw.close();
      }
    }

    it("fails loudly, naming the task, when the assignee row is missing", async () => {
      insertRaw("assignee_id", ["ghost"]);

      await expect(repository.findById("broken")).rejects.toThrow("Task broken: assignee name is missing");
      await expect(repository.list({ ...defaultQuery, assigneeId: "ghost" })).rejects.toThrow("Task broken");
    });

    it("fails loudly, naming the task, when the parent row is missing", async () => {
      insertRaw("parent_id", ["ghost"]);
      await expect(repository.findById("broken")).rejects.toThrow("Task broken: parent title is missing");
    });
  });

  describe("list", () => {
    it("returns nothing for an empty table", async () => {
      expect(await repository.list(defaultQuery)).toEqual({ items: [], itemCount: 0 });
    });

    it("lists top-level tasks only, with their subtask counts", async () => {
      await repository.create(newTask("parent", { createdAt: createdAt(1) }));
      await repository.create(newTask("child-a", { parentId: "parent", createdAt: createdAt(2) }));
      await repository.create(newTask("child-b", { parentId: "parent", createdAt: createdAt(3) }));
      await repository.create(newTask("alone", { createdAt: createdAt(4) }));

      const { items, itemCount } = await repository.list(defaultQuery);

      expect(items.map((task) => [task.id, task.subtaskCount])).toEqual([["alone", 0], ["parent", 2]]);
      expect(itemCount).toBe(2);
    });

    it("filters by status", async () => {
      await repository.create(newTask("a", { status: "todo", createdAt: createdAt(1) }));
      await repository.create(newTask("b", { status: "done", createdAt: createdAt(2) }));
      await repository.create(newTask("c", { status: "in-progress", createdAt: createdAt(3) }));
      await repository.create(newTask("d", { status: "done", createdAt: createdAt(4) }));

      const result = await repository.list({ ...defaultQuery, status: "done" });

      expect(result.items.map((task) => task.id)).toEqual(["d", "b"]);
      expect(result.itemCount).toBe(2);
    });

    it("filters by parent, alone and with a status, and answers an unknown parent with nothing", async () => {
      await repository.create(newTask("p1", { createdAt: createdAt(1) }));
      await repository.create(newTask("p2", { createdAt: createdAt(2) }));
      await repository.create(newTask("p1-todo", { parentId: "p1", status: "todo", createdAt: createdAt(3) }));
      await repository.create(newTask("p1-done", { parentId: "p1", status: "done", createdAt: createdAt(4) }));
      await repository.create(newTask("p2-todo", { parentId: "p2", status: "todo", createdAt: createdAt(5) }));

      expect(await listIds({ parentId: "p1" })).toEqual(["p1-done", "p1-todo"]);
      expect(await listIds({ parentId: "p1", status: "done" })).toEqual(["p1-done"]);
      expect(await repository.list({ ...defaultQuery, parentId: "01990000-0000-7000-8000-000000000000" })).toEqual({
        items: [],
        itemCount: 0,
      });
    });

    describe("sorting", () => {
      beforeEach(async () => {
        await repository.create(newTask("high-old", { priority: "high", createdAt: createdAt(1) }));
        await repository.create(newTask("low-old", { priority: "low", createdAt: createdAt(2) }));
        await repository.create(newTask("medium", { priority: "medium", createdAt: createdAt(3) }));
        await repository.create(newTask("high-new", { priority: "high", createdAt: createdAt(4) }));
        await repository.create(newTask("low-new", { priority: "low", createdAt: createdAt(5) }));
      });

      it("sorts by priority descending by importance, newest first among equals", async () => {
        expect(await listIds({ sortKey: "priority", sortOrder: "desc" })).toEqual([
          "high-new",
          "high-old",
          "medium",
          "low-new",
          "low-old",
        ]);
      });

      it("sorts by priority ascending by importance, newest first among equals", async () => {
        expect(await listIds({ sortKey: "priority", sortOrder: "asc" })).toEqual([
          "low-new",
          "low-old",
          "medium",
          "high-new",
          "high-old",
        ]);
      });

      it("sorts by creation date, newest first descending and oldest first ascending", async () => {
        expect(await listIds({ sortKey: "createdAt", sortOrder: "desc" })).toEqual([
          "low-new",
          "high-new",
          "medium",
          "low-old",
          "high-old",
        ]);
        expect(await listIds({ sortKey: "createdAt", sortOrder: "asc" })).toEqual([
          "high-old",
          "low-old",
          "medium",
          "high-new",
          "low-new",
        ]);
      });

      it("orders tasks created in the same millisecond by id, so pages never repeat or skip", async () => {
        await repository.create(newTask("same-a", { createdAt: createdAt(9) }));
        await repository.create(newTask("same-b", { createdAt: createdAt(9) }));

        expect((await listIds({ sortKey: "createdAt", sortOrder: "desc" })).slice(0, 2)).toEqual(["same-b", "same-a"]);
        expect((await listIds({ sortKey: "createdAt", sortOrder: "asc" })).slice(-2)).toEqual(["same-a", "same-b"]);
      });
    });

    describe("paging", () => {
      beforeEach(async () => {
        for (let minute = 1; minute <= 5; minute++) {
          await repository.create(newTask(`task-${String(minute)}`, { createdAt: createdAt(minute) }));
        }
      });

      it("returns each page without repeats or gaps and the total on every page", async () => {
        const pages = await Promise.all(
          [1, 2, 3, 4].map((page) => repository.list({ ...defaultQuery, page, perPage: 2 })),
        );

        expect(pages.map(({ items }) => items.map((task) => task.id))).toEqual([
          ["task-5", "task-4"],
          ["task-3", "task-2"],
          ["task-1"],
          [],
        ]);
        expect(pages.map(({ itemCount }) => itemCount)).toEqual([5, 5, 5, 5]);
      });

      it("counts all matching tasks, not the page, when filter and paging combine", async () => {
        // Created low, high, medium: the priority order (high, medium, low) differs from the creation order.
        await repository.create(newTask("done-1", { status: "done", priority: "low", createdAt: createdAt(10) }));
        await repository.create(newTask("done-2", { status: "done", priority: "high", createdAt: createdAt(11) }));
        await repository.create(newTask("done-3", { status: "done", priority: "medium", createdAt: createdAt(12) }));
        const query = { ...defaultQuery, status: "done", sortKey: "priority", perPage: 2 } as const;

        const first = await repository.list({ ...query, page: 1 });
        const second = await repository.list({ ...query, page: 2 });

        expect(first.items.map((task) => task.id)).toEqual(["done-2", "done-3"]);
        expect(second.items.map((task) => task.id)).toEqual(["done-1"]);
        expect([first.itemCount, second.itemCount]).toEqual([3, 3]);
      });
    });

    describe("search", () => {
      beforeEach(async () => {
        await repository.create(newTask("login", { title: "Fix login", createdAt: createdAt(1) }));
        await repository.create(
          newTask("docs", { title: "Write docs", description: "login page notes", createdAt: createdAt(2) }),
        );
        await repository.create(newTask("sprint", { title: "Plan sprint", createdAt: createdAt(3) }));
      });

      it("finds a substring in the title or the description, ignoring letter case", async () => {
        const result = await repository.list({ ...defaultQuery, search: "LOGIN" });

        expect(result.items.map((task) => task.id)).toEqual(["docs", "login"]);
        expect(result.itemCount).toBe(2);
      });

      it("finds a substring in the middle of a word", async () => {
        expect(await listIds({ search: "ogi" })).toEqual(["docs", "login"]);
      });

      it("respects the status filter and paging", async () => {
        await repository.update("docs", { status: "done", updatedAt: TIMESTAMP });

        expect(await listIds({ search: "login", status: "done" })).toEqual(["docs"]);
        const secondPage = await repository.list({ ...defaultQuery, search: "login", page: 2, perPage: 1 });

        expect(secondPage.items.map((task) => task.id)).toEqual(["login"]);
        expect(secondPage.itemCount).toBe(2);
      });

      it("searches only the tasks the filters allow, subtasks included only under their parent", async () => {
        await repository.create(
          newTask("sub", { title: "login subtask", parentId: "sprint", createdAt: createdAt(4) }),
        );

        expect(await listIds({ search: "login" })).toEqual(["docs", "login"]);
        expect(await listIds({ search: "login", parentId: "sprint" })).toEqual(["sub"]);
      });

      it("treats %, _ and \\ as plain characters", async () => {
        await repository.create(newTask("percent", { title: "Done 100% of it", createdAt: createdAt(4) }));
        await repository.create(newTask("underscore", { description: "see my_file", createdAt: createdAt(5) }));
        await repository.create(newTask("backslash", { title: "path C:\\dev", createdAt: createdAt(6) }));
        await repository.create(newTask("plain", { title: "100 of it, myxfile", createdAt: createdAt(7) }));

        expect(await listIds({ search: "%" })).toEqual(["percent"]);
        expect(await listIds({ search: "100%" })).toEqual(["percent"]);
        expect(await listIds({ search: "_" })).toEqual(["underscore"]);
        expect(await listIds({ search: "my_f" })).toEqual(["underscore"]);
        expect(await listIds({ search: "\\" })).toEqual(["backslash"]);
        expect(await listIds({ search: "c:\\d" })).toEqual(["backslash"]);
      });

      it("ignores letter case for Ukrainian text in the title and the description", async () => {
        await repository.create(newTask("kyiv", { title: "Київ", createdAt: createdAt(4) }));
        await repository.create(newTask("porch", { description: "ҐАНОК біля дому", createdAt: createdAt(5) }));

        expect(await listIds({ search: "київ" })).toEqual(["kyiv"]);
        expect(await listIds({ search: "КИЇВ" })).toEqual(["kyiv"]);
        expect(await listIds({ search: "ґанок" })).toEqual(["porch"]);
        expect(await listIds({ search: "ҐАНОК" })).toEqual(["porch"]);
      });

      it("treats the three apostrophes as one character, in the title and the description", async () => {
        await repository.create(newTask("title", { title: "Зустріч з Мар'яною", createdAt: createdAt(4) }));
        await repository.create(newTask("description", { description: "it’s O’Neil", createdAt: createdAt(5) }));
        await repository.create(newTask("modifier", { title: "Марʼяна", createdAt: createdAt(6) }));

        for (const apostrophe of ["'", "’", "ʼ"]) {
          expect(await listIds({ search: apostrophe })).toEqual(["modifier", "description", "title"]);
          expect(await listIds({ search: `Мар${apostrophe}ян` })).toEqual(["modifier", "title"]);
          expect(await listIds({ search: `IT${apostrophe}S` })).toEqual(["description"]);
        }
      });

      it("keeps a quote-shaped search a plain text", async () => {
        expect(await listIds({ search: "'; DROP TABLE tasks; --" })).toEqual([]);
        expect(await listIds()).toEqual(["sprint", "docs", "login"]);
      });

      it("lists everything when there is no search", async () => {
        expect(await listIds({ search: undefined })).toEqual(["sprint", "docs", "login"]);
      });
    });

    describe("assignee filter", () => {
      beforeEach(async () => {
        await database.client.insert(members).values([
          { id: "anna", name: "Anna", nameNormalized: "anna", nameLength: 4, createdAt: TIMESTAMP },
          { id: "boris", name: "Boris", nameNormalized: "boris", nameLength: 5, createdAt: TIMESTAMP },
        ]);
        await repository.create(newTask("parent", { assigneeId: "anna", priority: "low", createdAt: createdAt(1) }));
        await repository.create(
          newTask("sub-boris", { parentId: "parent", assigneeId: "boris", status: "done", createdAt: createdAt(2) }),
        );
        await repository.create(newTask("sub-free", { parentId: "parent", createdAt: createdAt(3) }));
        await repository.create(
          newTask("anna-done", { assigneeId: "anna", status: "done", priority: "high", createdAt: createdAt(4) }),
        );
        await repository.create(newTask("boris-todo", { assigneeId: "boris", createdAt: createdAt(5) }));
        await repository.create(newTask("free", { createdAt: createdAt(6) }));
      });

      it("keeps the list top-level only without the filter", async () => {
        expect(await listIds()).toEqual(["free", "boris-todo", "anna-done", "parent"]);
      });

      it("returns a member's tasks of any level, and not the parent of their subtask", async () => {
        expect(await listIds({ assigneeId: "boris" })).toEqual(["boris-todo", "sub-boris"]);
        expect(await listIds({ assigneeId: "anna" })).toEqual(["anna-done", "parent"]);
        const { items } = await repository.list({ ...defaultQuery, assigneeId: "boris" });

        expect(items.find((task) => task.id === "sub-boris")?.parent?.id).toBe("parent");
      });

      it("counts only the member's tasks", async () => {
        expect((await repository.list({ ...defaultQuery, assigneeId: "boris" })).itemCount).toBe(2);
      });

      it('returns tasks of any level without an assignee for "unassigned"', async () => {
        const result = await repository.list({ ...defaultQuery, assigneeId: "unassigned" });

        expect(result.items.map((task) => task.id)).toEqual(["free", "sub-free"]);
        expect(result.itemCount).toBe(2);
      });

      it("combines with the status", async () => {
        expect(await listIds({ assigneeId: "boris", status: "done" })).toEqual(["sub-boris"]);
        expect(await listIds({ assigneeId: "unassigned", status: "done" })).toEqual([]);
        expect(await listIds({ assigneeId: "unassigned", status: "todo" })).toEqual(["free", "sub-free"]);
      });

      it("combines with the parent filter", async () => {
        expect(await listIds({ assigneeId: "boris", parentId: "parent" })).toEqual(["sub-boris"]);
        expect(await listIds({ assigneeId: "anna", parentId: "parent" })).toEqual([]);
        expect(await listIds({ assigneeId: "unassigned", parentId: "parent" })).toEqual(["sub-free"]);
      });

      it("combines with search, sort and paging, and counts all matches", async () => {
        await repository.create(newTask("anna-docs", { title: "Docs", assigneeId: "anna", createdAt: createdAt(7) }));

        const search = await repository.list({ ...defaultQuery, assigneeId: "anna", search: "DOCS" });

        expect(search.items.map((task) => task.id)).toEqual(["anna-docs"]);
        expect(search.itemCount).toBe(1);

        const byPriority = { ...defaultQuery, assigneeId: "anna", sortKey: "priority", sortOrder: "desc" } as const;
        const first = await repository.list({ ...byPriority, perPage: 2, page: 1 });
        const second = await repository.list({ ...byPriority, perPage: 2, page: 2 });

        expect(first.items.map((task) => task.id)).toEqual(["anna-done", "anna-docs"]);
        expect(second.items.map((task) => task.id)).toEqual(["parent"]);
        expect([first.itemCount, second.itemCount]).toEqual([3, 3]);
      });

      it("combines the assignee, the status, the priority order and paging, and counts all matches", async () => {
        await repository.create(newTask("anna-a", { assigneeId: "anna", status: "done", priority: "medium", createdAt: createdAt(7) }));
        await repository.create(newTask("anna-b", { assigneeId: "anna", status: "done", priority: "low", createdAt: createdAt(8) }));
        await repository.create(newTask("anna-c", { assigneeId: "anna", status: "done", priority: "high", createdAt: createdAt(9) }));
        await repository.create(newTask("boris-done", { assigneeId: "boris", status: "done", priority: "high", createdAt: createdAt(10) }));
        const query = { ...defaultQuery, assigneeId: "anna", status: "done", sortKey: "priority", perPage: 2 } as const;

        const first = await repository.list({ ...query, page: 1 });
        const second = await repository.list({ ...query, page: 2 });

        expect(first.items.map((task) => task.id)).toEqual(["anna-c", "anna-done"]);
        expect(second.items.map((task) => task.id)).toEqual(["anna-a", "anna-b"]);
        expect([first.itemCount, second.itemCount]).toEqual([4, 4]);
      });

      it("answers a member id nobody has with nothing, not an error", async () => {
        expect(await repository.list({ ...defaultQuery, assigneeId: "01990000-0000-7000-8000-000000000000" })).toEqual({
          items: [],
          itemCount: 0,
        });
      });

      it("removes a task from the member's list when the assignee is cleared", async () => {
        await repository.update("boris-todo", { assigneeId: null, updatedAt: TIMESTAMP });

        expect(await listIds({ assigneeId: "boris" })).toEqual(["sub-boris"]);
        expect(await listIds({ assigneeId: "unassigned" })).toContain("boris-todo");
      });
    });
  });

  describe("subtask progress", () => {
    beforeEach(async () => {
      await repository.create(newTask("parent", { createdAt: createdAt(1) }));
      await repository.create(newTask("done-1", { parentId: "parent", status: "done", createdAt: createdAt(2) }));
      await repository.create(newTask("done-2", { parentId: "parent", status: "done", createdAt: createdAt(3) }));
      await repository.create(newTask("open", { parentId: "parent", status: "in-progress", createdAt: createdAt(4) }));
      await repository.create(newTask("loner", { createdAt: createdAt(5) }));
    });

    async function progress(id: string): Promise<[number, number]> {
      const task = await repository.findById(id);
      return [task?.subtaskDoneCount ?? -1, task?.subtaskCount ?? -1];
    }

    async function listedProgress(
      id: string,
      query: Partial<TasksListQuery> = {},
    ): Promise<[number, number] | undefined> {
      const task = (await repository.list({ ...defaultQuery, ...query })).items.find((item) => item.id === id);
      return task && [task.subtaskDoneCount, task.subtaskCount];
    }

    it("carries the done count and the total in the list and in a single task, 0 and 0 without subtasks", async () => {
      expect(await listedProgress("parent")).toEqual([2, 3]);
      expect(await progress("parent")).toEqual([2, 3]);
      expect(await listedProgress("loner")).toEqual([0, 0]);
      expect(await progress("loner")).toEqual([0, 0]);
    });

    it("counts 0 done out of 0 for a subtask", async () => {
      expect(await progress("done-1")).toEqual([0, 0]);
    });

    it("counts all subtasks whatever the status, the assignee, the search or the date of the list", async () => {
      await database.client.insert(members).values({
        id: "anna",
        name: "Anna",
        nameNormalized: "anna",
        nameLength: 4,
        createdAt: TIMESTAMP,
      });
      await repository.update("open", { assigneeId: "anna", updatedAt: TIMESTAMP });
      await repository.update("parent", { title: "Findable parent", updatedAt: TIMESTAMP });

      expect(await listedProgress("parent", { status: "todo" })).toEqual([2, 3]);
      expect(await listedProgress("parent", { search: "Findable" })).toEqual([2, 3]);
      expect(await listedProgress("parent", { createdFrom: createdAt(1) })).toEqual([2, 3]);
      expect(await listedProgress("parent", { createdFrom: createdAt(4) })).toBeUndefined();
      expect(await listedProgress("open", { assigneeId: "anna" })).toEqual([0, 0]);
      expect(await listedProgress("parent", { sortKey: "priority", sortOrder: "asc" })).toEqual([2, 3]);
    });

    it("follows a status change of a subtask", async () => {
      await repository.update("open", { status: "done", updatedAt: TIMESTAMP });
      expect(await progress("parent")).toEqual([3, 3]);
      expect(await listedProgress("parent")).toEqual([3, 3]);

      await repository.update("done-1", { status: "in-progress", updatedAt: TIMESTAMP });

      expect(await progress("parent")).toEqual([2, 3]);
      expect(await listedProgress("parent")).toEqual([2, 3]);
    });

    it("follows a deleted and an added subtask", async () => {
      await repository.delete("done-1");
      expect(await progress("parent")).toEqual([1, 2]);
      expect(await listedProgress("parent")).toEqual([1, 2]);

      await repository.create(newTask("added", { parentId: "parent", createdAt: createdAt(6) }));

      expect(await progress("parent")).toEqual([1, 3]);
      expect(await listedProgress("parent")).toEqual([1, 3]);
    });

    it("answers a page of tasks with subtasks in the same two statements, one task read in one", async () => {
      const prepare = vi.spyOn(DatabaseSync.prototype, "prepare");
      try {
        await repository.list({ ...defaultQuery, perPage: 10 });
        expect(prepare.mock.calls).toHaveLength(2);
        prepare.mockClear();
        await repository.findById("parent");

        expect(prepare.mock.calls).toHaveLength(1);
      } finally {
        prepare.mockRestore();
      }
    });
  });

  describe("created from", () => {
    const BOUNDARY = "2026-01-01T10:30:00.000Z";

    beforeEach(async () => {
      await database.client.insert(members).values({
        id: "anna",
        name: "Anna",
        nameNormalized: "anna",
        nameLength: 4,
        createdAt: TIMESTAMP,
      });
      await repository.create(newTask("old", { title: "report old", createdAt: createdAt(10), assigneeId: "anna" }));
      await repository.create(newTask("edge", { title: "report edge", createdAt: BOUNDARY, status: "done", priority: "high" }));
      await repository.create(newTask("new", { title: "other new", createdAt: createdAt(40), assigneeId: "anna", priority: "low" }));
      await repository.create(
        newTask("sub-old", { parentId: "new", createdAt: createdAt(20), assigneeId: "anna", title: "report sub" }),
      );
      await repository.create(newTask("sub-new", { parentId: "new", createdAt: createdAt(50), assigneeId: "anna" }));
      await repository.create(newTask("sub-free", { parentId: "new", createdAt: createdAt(55) }));
    });

    it("includes a task created exactly at the date and leaves it out one second later", async () => {
      expect(await listIds({ createdFrom: BOUNDARY })).toEqual(["new", "edge"]);
      expect(await listIds({ createdFrom: "2026-01-01T10:30:01.000Z" })).toEqual(["new"]);
      expect(await listIds({ createdFrom: "2026-01-01T10:29:59.999Z" })).toEqual(["new", "edge"]);
    });

    it("compares an offset date as the same moment in UTC", async () => {
      expect(await listIds({ createdFrom: "2026-01-01T12:30:00.000+02:00" })).toEqual(["new", "edge"]);
      expect(await listIds({ createdFrom: "2026-01-01T12:30:01+02:00" })).toEqual(["new"]);
      expect(await listIds({ createdFrom: "2026-01-01T05:30:00-05:00" })).toEqual(["new", "edge"]);
    });

    it("lists nothing, with a zero total, for a future date and everything top-level without the option", async () => {
      const future = await repository.list({ ...defaultQuery, createdFrom: "2999-01-01T00:00:00.000Z" });
      expect(future).toEqual({ items: [], itemCount: 0 });
      expect(await listIds()).toEqual(["new", "edge", "old"]);
    });

    it("counts only the filtered rows in the page information", async () => {
      expect((await repository.list({ ...defaultQuery, createdFrom: BOUNDARY, perPage: 1, page: 2 }))).toMatchObject({
        items: [{ id: "edge" }],
        itemCount: 2,
      });
    });

    it("combines with the status, the parent, the search and the paging", async () => {
      expect(await listIds({ createdFrom: BOUNDARY, status: "done" })).toEqual(["edge"]);
      expect(await listIds({ createdFrom: BOUNDARY, status: "in-progress" })).toEqual([]);
      expect(await listIds({ createdFrom: createdAt(30), parentId: "new" })).toEqual(["sub-free", "sub-new"]);
      expect(await listIds({ createdFrom: createdAt(55), parentId: "new" })).toEqual(["sub-free"]);
      expect(await listIds({ createdFrom: BOUNDARY, search: "report" })).toEqual(["edge"]);
      expect(await listIds({ createdFrom: createdAt(0), search: "report" })).toEqual(["edge", "old"]);
      expect(await listIds({ createdFrom: createdAt(0), search: "report", perPage: 1, page: 2 })).toEqual(["old"]);
    });

    it("keeps or drops a subtask under an assignee option by its own creation time", async () => {
      expect(await listIds({ createdFrom: createdAt(30), assigneeId: "anna" })).toEqual(["sub-new", "new"]);
      expect(await listIds({ createdFrom: createdAt(0), assigneeId: "anna" })).toEqual(["sub-new", "new", "sub-old", "old"]);
      expect(await listIds({ createdFrom: createdAt(30), assigneeId: "unassigned" })).toEqual(["sub-free", "edge"]);
    });

    it("combines with both sorts and both directions", async () => {
      expect(await listIds({ createdFrom: createdAt(0), sortKey: "createdAt", sortOrder: "asc" })).toEqual(["old", "edge", "new"]);
      expect(await listIds({ createdFrom: BOUNDARY, sortKey: "priority", sortOrder: "desc" })).toEqual(["edge", "new"]);
      expect(await listIds({ createdFrom: BOUNDARY, sortKey: "priority", sortOrder: "asc" })).toEqual(["new", "edge"]);
    });
  });

  describe("createMany", () => {
    it("stores every task and returns them in the order given", async () => {
      await repository.create(newTask("parent"));

      const created = await repository.createMany([
        newTask("b", { parentId: "parent" }),
        newTask("a", { parentId: "parent" }),
      ]);

      expect(created.map((task) => task.id)).toEqual(["b", "a"]);
      expect((await repository.findById("parent"))?.subtaskCount).toBe(2);
    });

    it("stores nothing when one of them fails", async () => {
      await repository.create(newTask("parent"));

      await expect(repository.createMany([
        newTask("a", { parentId: "parent" }),
        newTask("b", { parentId: "parent" }),
        newTask("a", { parentId: "parent" }),
      ])).rejects.toThrow();

      expect(await listIds({ parentId: "parent" })).toEqual([]);
      await expect(repository.createMany([newTask("c", { parentId: "parent" })])).resolves.toHaveLength(1);
    });
  });

  describe("listOpenByAssignee", () => {
    beforeEach(async () => {
      await database.client.insert(members).values([
        { id: "anna", name: "Anna", nameNormalized: "anna", nameLength: 4, createdAt: TIMESTAMP },
        { id: "boris", name: "Boris", nameNormalized: "boris", nameLength: 5, createdAt: TIMESTAMP },
      ]);
    });

    const idsOf = async (limit: number, assigneeId = "anna") =>
      (await repository.listOpenByAssignee(assigneeId, limit)).items.map((task) => task.id);

    it("holds only the member's tasks and subtasks that are not done, whatever the other statuses", async () => {
      await repository.create(newTask("todo", { assigneeId: "anna" }));
      await repository.create(newTask("blocked", { assigneeId: "anna", status: "blocked" }));
      await repository.create(newTask("progress", { assigneeId: "anna", status: "in-progress" }));
      await repository.create(newTask("done", { assigneeId: "anna", status: "done" }));
      await repository.create(newTask("other", { assigneeId: "boris" }));
      await repository.create(newTask("free"));
      await repository.create(newTask("sub", { assigneeId: "anna", parentId: "free" }));

      expect((await idsOf(10)).sort()).toEqual(["blocked", "progress", "sub", "todo"]);
    });

    it("orders by priority high first, then the longest since the last update, then id; the count ignores the limit", async () => {
      const at = (minute: number) => createdAt(minute);
      await repository.create(newTask("low-old", { assigneeId: "anna", priority: "low", updatedAt: at(0) }));
      await repository.create(newTask("med-new", { assigneeId: "anna", priority: "medium", updatedAt: at(9) }));
      await repository.create(newTask("med-old", { assigneeId: "anna", priority: "medium", updatedAt: at(1) }));
      await repository.create(newTask("high-b", { assigneeId: "anna", priority: "high", updatedAt: at(5) }));
      await repository.create(newTask("high-a", { assigneeId: "anna", priority: "high", updatedAt: at(5) }));

      const result = await repository.listOpenByAssignee("anna", 4);

      expect(result.items.map((task) => task.id)).toEqual(["high-a", "high-b", "med-old", "med-new"]);
      expect(result.itemCount).toBe(5);
    });

    it("returns nothing for a member without tasks", async () => {
      expect(await repository.listOpenByAssignee("boris", 100)).toEqual({ items: [], itemCount: 0 });
    });
  });
});
