import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { ConfigService } from "../config/config.service";
import { DbAdapter } from "./db.adapter";
import { isUniqueConstraintViolation } from "./db.errors";
import { members, tasks } from "./schema";

const TIMESTAMP = "2026-01-01T10:00:00.000Z";

function member(id: string, name: string) {
  return { id, name, nameNormalized: name.toLowerCase(), nameLength: name.length, createdAt: TIMESTAMP };
}

describe("isUniqueConstraintViolation", () => {
  let directory: string;
  let database: DbAdapter;

  beforeEach(async () => {
    directory = mkdtempSync(join(tmpdir(), "devlog-db-errors-test-"));
    database = new DbAdapter(new ConfigService({
      OPENAI_API_KEY: "test",
      API_HOST: "127.0.0.1",
      API_PORT: "4000",
      DATABASE_PATH: join(directory, "test.db"),
    }));
    await database.migrate();
    await database.client.insert(members).values(member("a", "anna"));
  });

  afterEach(() => {
    database.close();
    rmSync(directory, { recursive: true, force: true });
  });

  it("recognises a real unique-index violation by its result code, down the cause chain", async () => {
    const failure = await database.client.insert(members).values(member("b", "anna")).catch((error: unknown) => error);

    expect(failure).toBeInstanceOf(Error);
    expect(isUniqueConstraintViolation(failure)).toBe(true);
    expect(isUniqueConstraintViolation(new Error("wrapped", { cause: failure }))).toBe(true);
  });

  it("does not recognise a primary key violation, a foreign key violation or a plain error", async () => {
    const primaryKey = await database.client.insert(members).values(member("a", "boris")).catch((error: unknown) => error);
    const foreignKey = await database.client
      .insert(tasks)
      .values({
        id: "t",
        title: "Task",
        description: "",
        status: "todo",
        priority: "medium",
        assigneeId: "nobody",
        createdAt: TIMESTAMP,
        updatedAt: TIMESTAMP,
      })
      .catch((error: unknown) => error);

    expect(primaryKey).toBeInstanceOf(Error);
    expect(foreignKey).toBeInstanceOf(Error);
    expect(isUniqueConstraintViolation(primaryKey)).toBe(false);
    expect(isUniqueConstraintViolation(foreignKey)).toBe(false);
    expect(isUniqueConstraintViolation(new Error("UNIQUE constraint failed: members.name"))).toBe(false);
    expect(isUniqueConstraintViolation("text")).toBe(false);
  });
});
