import type { SQLInputValue } from "node:sqlite";

import { drizzle } from "drizzle-orm/sqlite-proxy";
import { migrate } from "drizzle-orm/sqlite-proxy/migrator";
import { inject, injectable } from "inversify";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";

import type { DbClient } from "./db.types";

import { ConfigService } from "../config/config.service";
import {
  DB_ALPHABET_SORT_KEY_FUNCTION,
  DB_FOLD_TEXT_FUNCTION,
  DB_MIGRATIONS_FOLDER,
  DB_MIGRATIONS_TABLE,
} from "./db.constants";
import { isUniqueConstraintViolation, MemberNameConflictError } from "./db.errors";
import { AlphabetSortKey } from "./db.sort-key";
import { foldText } from "./db.text-fold";
import { members, tasks } from "./schema";

@injectable()
export class DbAdapter {
  readonly client: DbClient;
  private readonly sqlite: DatabaseSync;

  constructor(@inject(ConfigService) config: ConfigService) {
    const path = config.get("DATABASE_PATH");

    mkdirSync(dirname(path), { recursive: true });
    this.sqlite = new DatabaseSync(path, { enableForeignKeyConstraints: true });

    this.sqlite.function(DB_FOLD_TEXT_FUNCTION, { deterministic: true }, (value) =>
      typeof value === "string" ? foldText(value) : value);

    const sortKey = new AlphabetSortKey();
    this.sqlite.function(DB_ALPHABET_SORT_KEY_FUNCTION, { deterministic: true }, (value) =>
      typeof value === "string" ? sortKey.keyOf(value) : value);

    this.client = drizzle(
      (query, params, method) => Promise.resolve(this.execute(query, params, method)),
      // `client.batch([...])` is the one way to write several rows atomically: all statements or none.
      (batch) => Promise.resolve(this.executeInTransaction(batch)),
      { schema: { members, tasks } },
    );
  }

  async migrate(migrationsFolder: string = DB_MIGRATIONS_FOLDER): Promise<number> {
    const appliedBefore = this.countAppliedMigrations();

    try {
      await migrate(this.client, (queries) => {
        this.runInTransaction(queries);
        return Promise.resolve();
      }, { migrationsFolder, migrationsTable: DB_MIGRATIONS_TABLE });
    } catch (error) {
      if (!isUniqueConstraintViolation(error)) throw error;

      const groups = this.findMemberNameConflicts();
      if (groups.length === 0) throw error;

      throw new MemberNameConflictError(groups);
    }

    return this.countAppliedMigrations() - appliedBefore;
  }

  close(): void {
    this.sqlite.close();
  }

  private execute(query: string, params: unknown[], method: "run" | "all" | "values" | "get"): { rows: unknown[] } {
    const statement = this.sqlite.prepare(query);
    const values = params as SQLInputValue[];

    if (method === "run") {
      statement.run(...values);
      return { rows: [] };
    }

    statement.setReturnArrays(true);
    // With array rows enabled the driver returns value arrays, which its typings do not describe.
    if (method === "get") return { rows: statement.get(...values) as unknown as unknown[] };
    return { rows: statement.all(...values) };
  }

  private executeInTransaction(
    batch: { sql: string; params: unknown[]; method: "run" | "all" | "values" | "get" }[],
  ): { rows: unknown[] }[] {
    this.sqlite.exec("BEGIN");
    try {
      const results = batch.map(({ sql, params, method }) => this.execute(sql, params, method));

      this.sqlite.exec("COMMIT");

      return results;
    } catch (error) {
      this.rollbackKeepingError();
      throw error;
    }
  }

  // SQLite may have rolled back by itself (a full disk), and then ROLLBACK throws: the original error must survive.
  private rollbackKeepingError(): void {
    try {
      this.sqlite.exec("ROLLBACK");
    } catch {
      // No transaction is active any more: nothing to undo.
    }
  }

  private runInTransaction(queries: readonly string[]): void {
    this.sqlite.exec("PRAGMA foreign_keys=OFF");

    try {
      this.sqlite.exec("BEGIN");

      try {
        for (const query of queries) this.sqlite.exec(query);
        this.assertNoForeignKeyViolations();
        this.sqlite.exec("COMMIT");
      } catch (error) {
        this.sqlite.exec("ROLLBACK");
        throw error;
      }
    } finally {
      this.sqlite.exec("PRAGMA foreign_keys=ON");
    }
  }

  private findMemberNameConflicts(): string[][] {
    const rows = this.sqlite
      .prepare(
        `SELECT group_concat(id) AS ids FROM (SELECT id, fold_text(trim(name)) AS folded FROM members ORDER BY id)
        GROUP BY folded HAVING count(*) > 1 ORDER BY min(id)`,
      )
      .all();

    return rows.map((row) => String(row.ids).split(",").sort());
  }

  private assertNoForeignKeyViolations(): void {
    const violation = this.sqlite.prepare("PRAGMA foreign_key_check").get();
    if (violation) throw new Error(`Migration left a foreign key violation in table "${String(violation.table)}"`);
  }

  private countAppliedMigrations(): number {
    const hasTable = this.sqlite.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?").get(DB_MIGRATIONS_TABLE);
    if (!hasTable) return 0;

    const row = this.sqlite.prepare(`SELECT count(*) AS total FROM "${DB_MIGRATIONS_TABLE}"`).get();

    return Number(row?.total);
  }
}
