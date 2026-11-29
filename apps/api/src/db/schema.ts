import type { TaskPriority, TaskStatus } from "@packages/contract";
import type { AnySQLiteColumn } from "drizzle-orm/sqlite-core";

import { taskPrioritySchema, taskStatusSchema } from "@packages/contract";
import { sql } from "drizzle-orm";
import { check, index, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

// CHECK constraints cannot take bound parameters, so the allowed values (our own contract enums, never user input)
// are written into the DDL as quoted literals.
const quotedList = (values: readonly string[]) => sql.raw(values.map((value) => `'${value}'`).join(", "));

export const members = sqliteTable(
  "members",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    createdAt: text("created_at").notNull(),
  },
  (table) => [
    // Backstop for the service's duplicate check; lower() folds ASCII only, the service compares fully.
    uniqueIndex("members_name_lower_unique").on(sql`lower(${table.name})`),
    index("members_name_idx").on(table.name),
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
    parentId: text("parent_id").references((): AnySQLiteColumn => tasks.id, { onDelete: "cascade" }),
    assigneeId: text("assignee_id").references(() => members.id, { onDelete: "set null" }),
    createdAt: text("created_at").notNull(),
    updatedAt: text("updated_at").notNull(),
  },
  (table) => [
    check("tasks_status_check", sql`${table.status} IN (${quotedList(taskStatusSchema.options)})`),
    check("tasks_priority_check", sql`${table.priority} IN (${quotedList(taskPrioritySchema.options)})`),
    index("tasks_parent_id_idx").on(table.parentId),
    index("tasks_assignee_id_idx").on(table.assigneeId),
    index("tasks_status_idx").on(table.status),
    index("tasks_priority_idx").on(table.priority),
    index("tasks_created_at_idx").on(table.createdAt),
  ],
);
