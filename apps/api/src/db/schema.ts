import type { TaskPriority, TaskStatus } from "@packages/contract";
import type { AnySQLiteColumn } from "drizzle-orm/sqlite-core";

import {
  TASK_MAX_ESTIMATE_MINUTES,
  TASK_MIN_ESTIMATE_MINUTES,
  taskPrioritySchema,
  taskStatusSchema,
} from "@packages/contract";
import { sql } from "drizzle-orm";
import { check, index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

// CHECK constraints cannot take bound parameters, so the allowed values (our own contract enums, never user input)
// are written into the DDL as quoted literals.
const quotedList = (values: readonly string[]) => sql.raw(values.map((value) => `'${value}'`).join(", "));

export const members = sqliteTable(
  "members",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    // The name trimmed and folded by `foldText` (lower case in full Unicode, one apostrophe kind), written by the
    // service's `MemberNameMatcher`: the exact
    // duplicate check is a lookup on this unique index.
    nameNormalized: text("name_normalized").notNull(),
    // Letters in `name_normalized`: a name within N edits of another has a length within N of it, so similar-name
    // candidates are read by this index instead of loading every member.
    nameLength: integer("name_length").notNull(),
    createdAt: text("created_at").notNull(),
  },
  (table) => [
    uniqueIndex("members_name_normalized_unique").on(table.nameNormalized),
    index("members_name_length_idx").on(table.nameLength),
  ],
);

export const tasks = sqliteTable(
  "tasks",
  {
    id: text("id").primaryKey(),
    title: text("title").notNull(),
    description: text("description").notNull(),
    status: text("status").$type<TaskStatus>().notNull(),
    priority: text("priority").$type<TaskPriority>().notNull(),
    // Whole minutes (min … max, checked by the contract and by tasks_estimate_check); null = no estimate.
    estimateMinutes: integer("estimate_minutes"),
    parentId: text("parent_id").references((): AnySQLiteColumn => tasks.id, { onDelete: "cascade" }),
    assigneeId: text("assignee_id").references(() => members.id, { onDelete: "set null" }),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    check("tasks_status_check", sql`${table.status} IN (${quotedList(taskStatusSchema.options)})`),
    check("tasks_priority_check", sql`${table.priority} IN (${quotedList(taskPrioritySchema.options)})`),
    check(
      "tasks_estimate_check",
      sql`${table.estimateMinutes} IS NULL OR ${table.estimateMinutes} BETWEEN ${sql.raw(String(TASK_MIN_ESTIMATE_MINUTES))} AND ${sql.raw(String(TASK_MAX_ESTIMATE_MINUTES))}`,
    ),
    index("tasks_parent_id_idx").on(table.parentId),
    index("tasks_assignee_id_idx").on(table.assigneeId),
    index("tasks_status_idx").on(table.status),
    index("tasks_created_at_idx").on(table.createdAt),
  ],
);
