import { eq, sql } from "drizzle-orm";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { ConfigService } from "../config/config.service";
import { MembersRepository } from "../modules/members/members.repository";
import { TasksRepository } from "../modules/tasks/tasks.repository";
import { ErrorLogSerializer } from "../shared/errors/error-log.serializer";
import { DbAdapter } from "./db.adapter";
import { DB_MIGRATIONS_FOLDER } from "./db.constants";
import { MemberNameConflictError } from "./db.errors";
import { members, tasks } from "./schema";

const RECREATE_TAG = "0001_recreate_tasks";

// The shape drizzle-kit generates when a column changes: a new table, a copy, a drop and a rename.
const RECREATE_TASKS_MIGRATION = `PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE \`__new_tasks\` (
  \`id\` text PRIMARY KEY NOT NULL,
  \`title\` text NOT NULL,
  \`description\` text NOT NULL,
  \`status\` text NOT NULL,
  \`priority\` text NOT NULL,
  \`parent_id\` text,
  \`assignee_id\` text,
  \`created_at\` text NOT NULL,
  \`updated_at\` text NOT NULL,
  FOREIGN KEY (\`parent_id\`) REFERENCES \`tasks\`(\`id\`) ON UPDATE no action ON DELETE cascade,
  FOREIGN KEY (\`assignee_id\`) REFERENCES \`members\`(\`id\`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
INSERT INTO \`__new_tasks\`(\`id\`, \`title\`, \`description\`, \`status\`, \`priority\`, \`parent_id\`, \`assignee_id\`, \`created_at\`, \`updated_at\`) SELECT \`id\`, \`title\`, \`description\`, \`status\`, \`priority\`, \`parent_id\`, \`assignee_id\`, \`created_at\`, \`updated_at\` FROM \`tasks\`;--> statement-breakpoint
DROP TABLE \`tasks\`;--> statement-breakpoint
ALTER TABLE \`__new_tasks\` RENAME TO \`tasks\`;--> statement-breakpoint
PRAGMA foreign_keys=ON;
`;

const TIMESTAMP = "2026-01-01T10:00:00.000Z";
const MEMBER_ID = "01990000-0000-7000-8000-000000000001";
const PARENT_ID = "01990000-0000-7000-8000-000000000002";
const SUBTASK_ID = "01990000-0000-7000-8000-000000000003";

describe("DbAdapter migrations", () => {
  let directory: string;
  let database: DbAdapter;
  let config: ConfigService;

  beforeEach(() => {
    directory = mkdtempSync(join(tmpdir(), "devlog-db-test-"));
    config = new ConfigService({
      OPENAI_API_KEY: "test",
      API_HOST: "127.0.0.1",
      API_PORT: "4000",
      DATABASE_PATH: join(directory, "test.db"),
    });
    database = new DbAdapter(config);
  });

  afterEach(() => {
    database.close();
    rmSync(directory, { recursive: true, force: true });
  });

  async function readForeignKeysSetting(): Promise<unknown> {
    const rows = await database.client.all<unknown[]>(sql`PRAGMA foreign_keys`);
    return rows[0]?.[0];
  }

  // Two migrations: the real initial one and the sample table recreate.
  function createMigrationsFolderWithRecreate(): string {
    const folder = join(directory, "migrations");
    mkdirSync(join(folder, "meta"), { recursive: true });
    cpSync(join(DB_MIGRATIONS_FOLDER, "0000_init.sql"), join(folder, "0000_init.sql"));
    writeFileSync(join(folder, `${RECREATE_TAG}.sql`), RECREATE_TASKS_MIGRATION);
    // Drizzle applies only migrations newer than the last applied one, so the sample's `when` follows every real one.
    const journal = JSON.parse(readFileSync(join(DB_MIGRATIONS_FOLDER, "meta", "_journal.json"), "utf8")) as {
      entries: { when: number }[];
    };
    const [initial] = journal.entries;
    const latestWhen = Math.max(...journal.entries.map((entry) => entry.when));
    const recreate = { idx: 1, version: "6", when: latestWhen + 1, tag: RECREATE_TAG, breakpoints: true };
    writeFileSync(
      join(folder, "meta", "_journal.json"),
      JSON.stringify({ ...journal, entries: [initial, recreate] }),
    );
    return folder;
  }

  it("keeps assignees and subtasks when a migration recreates the tasks table", async () => {
    const folder = createMigrationsFolderWithRecreate();
    await database.migrate(DB_MIGRATIONS_FOLDER);
    await database.client
      .insert(members)
      .values({ id: MEMBER_ID, name: "Anna", nameNormalized: "anna", nameLength: 4, createdAt: TIMESTAMP });
    const base = { description: "", status: "todo", priority: "medium", createdAt: TIMESTAMP, updatedAt: TIMESTAMP } as const;
    await database.client.insert(tasks).values({ ...base, id: PARENT_ID, title: "Parent", assigneeId: MEMBER_ID });
    await database.client
      .insert(tasks)
      .values({ ...base, id: SUBTASK_ID, title: "Subtask", parentId: PARENT_ID });

    const applied = await database.migrate(folder);

    expect(applied).toBe(1);
    const rows = await database.client.select().from(tasks).orderBy(tasks.id);
    expect(rows.map(({ id, parentId, assigneeId }) => ({ id, parentId, assigneeId }))).toEqual([
      { id: PARENT_ID, parentId: null, assigneeId: MEMBER_ID },
      { id: SUBTASK_ID, parentId: PARENT_ID, assigneeId: null },
    ]);
  });

  describe("members name columns migration", () => {
    // The folder as it was before the name columns existed: the first two real migrations only.
    function createPreviousMigrationsFolder(count = 2): string {
      const folder = join(directory, `previous-migrations-${count}`);
      mkdirSync(join(folder, "meta"), { recursive: true });
      const journal = JSON.parse(readFileSync(join(DB_MIGRATIONS_FOLDER, "meta", "_journal.json"), "utf8")) as {
        entries: { tag: string }[];
      };
      const previous = journal.entries.slice(0, count);
      for (const { tag } of previous) cpSync(join(DB_MIGRATIONS_FOLDER, `${tag}.sql`), join(folder, `${tag}.sql`));
      writeFileSync(join(folder, "meta", "_journal.json"), JSON.stringify({ ...journal, entries: previous }));
      return folder;
    }

    it("fills the normalised name and its length of members stored before, in full Unicode", async () => {
      expect(await database.migrate(createPreviousMigrationsFolder())).toBe(2);
      const names = ["Anna", "Олена", "ҐАНОК", "😀Zoe", "Мар’яна"];
      for (const [index, name] of names.entries()) {
        await database.client.run(
          sql`INSERT INTO members (id, name, created_at) VALUES (${`id-${index}`}, ${name}, ${TIMESTAMP})`,
        );
      }
      await database.client.run(
        sql`INSERT INTO tasks (id, title, description, status, priority, assignee_id, created_at, updated_at)
          VALUES (${PARENT_ID}, 'Task', '', 'todo', 'medium', 'id-1', ${TIMESTAMP}, ${TIMESTAMP})`,
      );

      expect(await database.migrate()).toBe(1);

      const rows = await database.client.select().from(members).orderBy(members.id);
      expect(rows.map(({ name, nameNormalized, nameLength }) => ({ name, nameNormalized, nameLength }))).toEqual([
        { name: "Anna", nameNormalized: "anna", nameLength: 4 },
        { name: "Олена", nameNormalized: "олена", nameLength: 5 },
        { name: "ҐАНОК", nameNormalized: "ґанок", nameLength: 5 },
        { name: "😀Zoe", nameNormalized: "😀zoe", nameLength: 4 },
        { name: "Мар’яна", nameNormalized: "мар'яна", nameLength: 7 },
      ]);
      expect(rows.map((row) => row.id)).toEqual(["id-0", "id-1", "id-2", "id-3", "id-4"]);
      expect((await database.client.select().from(tasks))[0]?.assigneeId).toBe("id-1");
      expect(await readForeignKeysSetting()).toBe(1);
    });

    describe("stored members equal ignoring case or apostrophe kind", () => {
      const NAMES: [string, string][] = [
        ["id-a1", "Олена"],
        ["id-a2", "олена"],
        ["id-b1", "Мар'яна"],
        ["id-b2", "Мар’яна"],
        ["id-c1", "Anna"],
      ];

      async function seedOldDatabase(): Promise<void> {
        await database.migrate(createPreviousMigrationsFolder(1));
        for (const [id, name] of NAMES) {
          await database.client.run(sql`INSERT INTO members (id, name, created_at) VALUES (${id}, ${name}, ${TIMESTAMP})`);
        }
        await database.client.run(
          sql`INSERT INTO tasks (id, title, description, status, priority, assignee_id, created_at, updated_at)
            VALUES (${PARENT_ID}, 'Task', '', 'todo', 'medium', 'id-a2', ${TIMESTAMP}, ${TIMESTAMP})`,
        );
        await database.client.run(
          sql`INSERT INTO tasks (id, title, description, status, priority, parent_id, created_at, updated_at)
            VALUES (${SUBTASK_ID}, 'Sub', '', 'todo', 'medium', ${PARENT_ID}, ${TIMESTAMP}, ${TIMESTAMP})`,
        );
      }

      async function snapshot(): Promise<unknown> {
        return {
          members: await database.client.all(sql`SELECT * FROM members ORDER BY id`),
          tasks: await database.client.all(sql`SELECT * FROM tasks ORDER BY id`),
          migrations: await database.client.all(sql`SELECT * FROM __drizzle_migrations`),
          tables: await database.client.all(sql`SELECT name, sql FROM sqlite_master ORDER BY name`),
        };
      }

      async function failedMigration(): Promise<unknown> {
        return database.migrate().catch((error: unknown) => error);
      }

      it("stops with the ids of the conflicting members and leaves the database unchanged", async () => {
        await seedOldDatabase();
        const before = await snapshot();

        const error = await failedMigration();

        expect(error).toBeInstanceOf(MemberNameConflictError);
        expect((error as MemberNameConflictError).code).toBe("MEMBER_NAME_CONFLICT");
        expect((error as MemberNameConflictError).data).toEqual({
          groups: [["id-a1", "id-a2"], ["id-b1", "id-b2"]],
          count: 4,
        });
        expect(await snapshot()).toEqual(before);
        expect(await readForeignKeysSetting()).toBe(1);
      });

      it("gives a log entry with the ids and none of the names", async () => {
        await seedOldDatabase();

        const error = (await failedMigration()) as MemberNameConflictError;

        const entry = JSON.stringify({
          error: new ErrorLogSerializer().serialize(error),
          data: error.data,
        });
        expect(entry).toContain("id-a1");
        expect(entry).toContain("id-b2");
        expect(entry).toContain("MEMBER_NAME_CONFLICT");
        for (const [, name] of NAMES) expect(entry).not.toContain(name);
      });

      it("upgrades the same old database once the conflict is gone", async () => {
        await seedOldDatabase();
        await database.client.run(sql`DELETE FROM members WHERE id IN ('id-a1', 'id-b1')`);
        await database.client.run(sql`UPDATE tasks SET assignee_id = 'id-a2' WHERE id = ${PARENT_ID}`);

        expect(await database.migrate()).toBe(2);

        const rows = await database.client.select().from(members).orderBy(members.id);
        expect(rows.map((row) => row.id)).toEqual(["id-a2", "id-b2", "id-c1"]);
        expect((await database.client.select().from(tasks)).length).toBe(2);
      });
    });

    it("enforces a unique normalised name after the migration", async () => {
      await database.migrate();
      await database.client
        .insert(members)
        .values({ id: "a", name: "Олена", nameNormalized: "олена", nameLength: 5, createdAt: TIMESTAMP });

      await expect(
        database.client
          .insert(members)
          .values({ id: "b", name: "олена", nameNormalized: "олена", nameLength: 5, createdAt: TIMESTAMP }),
      ).rejects.toThrow();
    });
  });

  it("keeps members, tasks and the assignee filter after the database is closed and opened again", async () => {
    await database.migrate();
    const membersRepository = new MembersRepository(database);
    await membersRepository.create({ id: MEMBER_ID, name: "Anna", nameNormalized: "anna", nameLength: 4, createdAt: TIMESTAMP });
    await new TasksRepository(database).create({
      id: PARENT_ID,
      title: "Parent",
      description: "",
      status: "todo",
      priority: "medium",
      parentId: null,
      assigneeId: MEMBER_ID,
      createdAt: TIMESTAMP,
      updatedAt: TIMESTAMP,
    });
    database.close();

    database = new DbAdapter(config);

    expect(await database.migrate()).toBe(0);
    const tasksQuery = { page: 1, perPage: 10, sortKey: "createdAt", sortOrder: "desc", assigneeId: MEMBER_ID } as const;
    const tasksRepository = new TasksRepository(database);
    expect((await tasksRepository.list(tasksQuery)).items.map((task) => task.id)).toEqual([PARENT_ID]);
    expect((await tasksRepository.findById(PARENT_ID))?.assignee?.id).toBe(MEMBER_ID);
    const membersQuery = { page: 1, perPage: 10, sortKey: "name", sortOrder: "asc" } as const;
    expect((await new MembersRepository(database).list(membersQuery)).items.map((member) => member.name)).toEqual(["Anna"]);
  });

  it("turns foreign keys back on after a migration and enforces them", async () => {
    await database.migrate(createMigrationsFolderWithRecreate());

    expect(await readForeignKeysSetting()).toBe(1);
    await expect(
      database.client.insert(tasks).values({
        id: PARENT_ID,
        title: "Orphan",
        description: "",
        status: "todo",
        priority: "medium",
        assigneeId: MEMBER_ID,
        createdAt: TIMESTAMP,
        updatedAt: TIMESTAMP,
      }),
    ).rejects.toThrow();
  });

  it("still cascades a parent's delete to its subtasks after the table was recreated", async () => {
    await database.migrate(createMigrationsFolderWithRecreate());
    const base = { description: "", status: "todo", priority: "medium", createdAt: TIMESTAMP, updatedAt: TIMESTAMP } as const;
    await database.client.insert(tasks).values({ ...base, id: PARENT_ID, title: "Parent" });
    await database.client.insert(tasks).values({ ...base, id: SUBTASK_ID, title: "Subtask", parentId: PARENT_ID });

    await database.client.delete(tasks).where(eq(tasks.id, PARENT_ID));

    expect(await database.client.select().from(tasks)).toEqual([]);
  });
});
