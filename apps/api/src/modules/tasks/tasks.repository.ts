import type { Task } from "@packages/contract";

import {
  paginationSortOrderSchema,
  TASK_UNASSIGNED_FILTER,
  taskPrioritySchema,
  taskSortKeySchema,
  taskStatusSchema,
} from "@packages/contract";
import { and, asc, count, desc, eq, gte, inArray, isNull, ne, or, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/sqlite-core";
import { inject, injectable } from "inversify";

import type { NewTask, TaskChanges, TasksListQuery, TasksListResult } from "./tasks.types";

import { DbAdapter } from "../../db/db.adapter";
import { LikePattern } from "../../db/db.like-pattern";
import { members, tasks } from "../../db/schema";

const parents = alias(tasks, "parents");

const taskColumns = {
  id: tasks.id,
  title: tasks.title,
  description: tasks.description,
  status: tasks.status,
  priority: tasks.priority,
  estimateMinutes: tasks.estimateMinutes,
  parentId: tasks.parentId,
  parentTitle: parents.title,
  assigneeId: tasks.assigneeId,
  assigneeName: members.name,
  // Written out: in a single-table select drizzle drops table prefixes from column references, which would make
  // the inner `id` ambiguous with the subtasks' own.
  subtaskCount: sql<number>`(select count(*) from ${tasks} as subtasks where subtasks.parent_id = tasks.id)`,
  subtaskDoneCount: sql<number>`(select count(*) from ${tasks} as subtasks where subtasks.parent_id = tasks.id and subtasks.status = ${taskStatusSchema.enum.done})`,
  createdAt: tasks.createdAt,
  updatedAt: tasks.updatedAt,
};

const priorityRank = sql`CASE ${tasks.priority} ${sql.join(
  taskPrioritySchema.options.map((priority, rank) => sql`WHEN ${priority} THEN ${rank}`),
  sql` `,
)} END`;

type TaskRow = {
  parentId: string | null;
  parentTitle: string | null;
  assigneeId: string | null;
  assigneeName: string | null;
} & Omit<Task, "parent" | "assignee">;

// A stored id whose joined name or title is missing means a broken link (foreign keys are enforced, so this is a
// bug or a damaged file): fail instead of showing an empty name. The message names the task, never user text.
function toTask({ parentId, parentTitle, assigneeId, assigneeName, ...task }: TaskRow): Task {
  if (parentId !== null && parentTitle === null) throw new Error(`Task ${task.id}: parent title is missing`);
  if (assigneeId !== null && assigneeName === null) throw new Error(`Task ${task.id}: assignee name is missing`);

  return {
    ...task,
    parent: parentId === null ? null : { id: parentId, title: parentTitle as string },
    assignee: assigneeId === null ? null : { id: assigneeId, name: assigneeName as string },
  };
}

function buildParentCondition({ parentId, assigneeId }: TasksListQuery) {
  if (parentId !== undefined) return eq(tasks.parentId, parentId);
  // The assignee filter looks at tasks of any level; without it the list is top-level only.
  return assigneeId === undefined ? isNull(tasks.parentId) : undefined;
}

function buildAssigneeCondition({ assigneeId }: TasksListQuery) {
  if (assigneeId === undefined) return undefined;
  return assigneeId === TASK_UNASSIGNED_FILTER ? isNull(tasks.assigneeId) : eq(tasks.assigneeId, assigneeId);
}

// `created_at` holds UTC ISO text with milliseconds (`Date.toISOString()`), so the offset form of the option is
// converted to that shape and compared as text; `tasks_created_at_idx` serves the range.
function buildCreatedFromCondition({ createdFrom }: TasksListQuery) {
  return createdFrom === undefined ? undefined : gte(tasks.createdAt, new Date(createdFrom).toISOString());
}

function buildWhere(query: TasksListQuery) {
  const { status, search } = query;
  const pattern = search === undefined ? undefined : new LikePattern(search);

  return and(
    buildParentCondition(query),
    buildAssigneeCondition(query),
    buildCreatedFromCondition(query),
    status === undefined ? undefined : eq(tasks.status, status),
    pattern === undefined
      ? undefined
      : or(pattern.matches(tasks.title), pattern.matches(tasks.description)),
  );
}

function buildOrderBy({ sortKey, sortOrder }: TasksListQuery) {
  const direction = sortOrder === paginationSortOrderSchema.enum.asc ? asc : desc;

  return sortKey === taskSortKeySchema.enum.priority
    ? [direction(priorityRank), desc(tasks.createdAt), desc(tasks.id)]
    : [direction(tasks.createdAt), direction(tasks.id)];
}

@injectable()
export class TasksRepository {
  constructor(@inject(DbAdapter) private readonly database: DbAdapter) {}

  async list(query: TasksListQuery): Promise<TasksListResult> {
    const where = buildWhere(query);

    const [items, [total]] = await Promise.all([
      this.database.client
        .select(taskColumns)
        .from(tasks)
        .leftJoin(parents, eq(tasks.parentId, parents.id))
        .leftJoin(members, eq(tasks.assigneeId, members.id))
        .where(where)
        .orderBy(...buildOrderBy(query))
        .limit(query.perPage)
        .offset((query.page - 1) * query.perPage),
      this.database.client.select({ total: count() }).from(tasks).where(where),
    ]);

    return { items: items.map(toTask), itemCount: total?.total ?? 0 };
  }

  // The open tasks (status not `done`, subtasks included) of one assignee: the first `limit` in a fixed order, highest
  // priority first, then the longest time since the last update, then id; `itemCount` is all of them.
  async listOpenByAssignee(assigneeId: string, limit: number): Promise<TasksListResult> {
    const where = and(eq(tasks.assigneeId, assigneeId), ne(tasks.status, taskStatusSchema.enum.done));

    const [items, [total]] = await Promise.all([
      this.database.client
        .select(taskColumns)
        .from(tasks)
        .leftJoin(parents, eq(tasks.parentId, parents.id))
        .leftJoin(members, eq(tasks.assigneeId, members.id))
        .where(where)
        .orderBy(desc(priorityRank), asc(tasks.updatedAt), asc(tasks.id))
        .limit(limit),
      this.database.client.select({ total: count() }).from(tasks).where(where),
    ]);

    return { items: items.map(toTask), itemCount: total?.total ?? 0 };
  }

  async create(task: NewTask): Promise<Task> {
    await this.database.client.insert(tasks).values(task);

    const created = await this.findById(task.id);
    if (created === undefined) throw new Error(`Task ${task.id}: not found after insert`);

    return created;
  }

  // All rows or none: one transaction. Returns the tasks in the order given. The rows are read inside the same batch,
  // so nothing can fail after COMMIT and make a stored write look like an error.
  async createMany(newTasks: NewTask[]): Promise<Task[]> {
    if (newTasks.length === 0) return [];

    const inserts = newTasks.map((task) => this.database.client.insert(tasks).values(task));
    const read = this.database.client
      .select(taskColumns)
      .from(tasks)
      .leftJoin(parents, eq(tasks.parentId, parents.id))
      .leftJoin(members, eq(tasks.assigneeId, members.id))
      .where(inArray(tasks.id, newTasks.map(({ id }) => id)));

    const results = await this.database.client.batch([...inserts, read] as unknown as [typeof read]);

    const rows = new Map((results[results.length - 1] as unknown as TaskRow[]).map((row) => [row.id, row]));

    return newTasks.map(({ id }) => {
      const row = rows.get(id);
      if (row === undefined) throw new Error(`Task ${id}: not found after insert`);
      return toTask(row);
    });
  }

  async findById(id: string): Promise<Task | undefined> {
    const [row] = await this.database.client
      .select(taskColumns)
      .from(tasks)
      .leftJoin(parents, eq(tasks.parentId, parents.id))
      .leftJoin(members, eq(tasks.assigneeId, members.id))
      .where(eq(tasks.id, id));

    return row && toTask(row);
  }

  async update(id: string, changes: TaskChanges): Promise<Task | undefined> {
    const updated = await this.database.client
      .update(tasks)
      .set(changes)
      .where(eq(tasks.id, id))
      .returning({ id: tasks.id });

    return updated.length === 0 ? undefined : this.findById(id);
  }

  async delete(id: string): Promise<boolean> {
    const deleted = await this.database.client.delete(tasks).where(eq(tasks.id, id)).returning({ id: tasks.id });
    return deleted.length > 0;
  }
}
