import type { Task } from "@packages/contract";

import {
  paginationSortOrderSchema,
  TASK_UNASSIGNED_FILTER,
  taskPrioritySchema,
  taskSortKeySchema,
} from "@packages/contract";
import { and, asc, count, desc, eq, isNull, or, sql } from "drizzle-orm";
import { inject, injectable } from "inversify";

import type { NewTask, TaskChanges, TasksListQuery, TasksListResult } from "./tasks.types";

import { DbAdapter } from "../../db/db.adapter";
import { LikePattern } from "../../db/db.like-pattern";
import { tasks } from "../../db/schema";

const taskColumns = {
  id: tasks.id,
  title: tasks.title,
  description: tasks.description,
  status: tasks.status,
  priority: tasks.priority,
  parentId: tasks.parentId,
  assigneeId: tasks.assigneeId,
  // Written out: in a single-table select drizzle drops table prefixes from column references, which would make
  // the inner `id` ambiguous with the subtasks' own.
  subtaskCount: sql<number>`(select count(*) from ${tasks} as subtasks where subtasks.parent_id = tasks.id)`,
  createdAt: tasks.createdAt,
  updatedAt: tasks.updatedAt,
};

const priorityRank = sql`CASE ${tasks.priority} ${sql.join(
  taskPrioritySchema.options.map((priority, rank) => sql`WHEN ${priority} THEN ${rank}`),
  sql` `,
)} END`;

function buildParentCondition({ parentId, assigneeId }: TasksListQuery) {
  if (parentId !== undefined) return eq(tasks.parentId, parentId);
  // The assignee filter looks at tasks of any level; without it the list is top-level only.
  return assigneeId === undefined ? isNull(tasks.parentId) : undefined;
}

function buildAssigneeCondition({ assigneeId }: TasksListQuery) {
  if (assigneeId === undefined) return undefined;
  return assigneeId === TASK_UNASSIGNED_FILTER ? isNull(tasks.assigneeId) : eq(tasks.assigneeId, assigneeId);
}

function buildWhere(query: TasksListQuery) {
  const { status, search } = query;
  const pattern = search === undefined ? undefined : new LikePattern(search);
  return and(
    buildParentCondition(query),
    buildAssigneeCondition(query),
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
        .where(where)
        .orderBy(...buildOrderBy(query))
        .limit(query.perPage)
        .offset((query.page - 1) * query.perPage),
      this.database.client.select({ total: count() }).from(tasks).where(where),
    ]);
    return { items, itemCount: total?.total ?? 0 };
  }

  async create(task: NewTask): Promise<Task> {
    await this.database.client.insert(tasks).values(task);
    return { ...task, subtaskCount: 0 };
  }

  async findById(id: string): Promise<Task | undefined> {
    const [task] = await this.database.client.select(taskColumns).from(tasks).where(eq(tasks.id, id));
    return task;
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
