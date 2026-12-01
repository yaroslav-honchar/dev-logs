import type {
  Task,
  TaskCreateInput,
  TaskListInput,
  TaskPage,
  TaskSubtasksCreateInput,
  TaskUpdateBody,
} from "@packages/contract";

import {
  PAGINATION_MAX_PER_PAGE,
  paginationSortOrderSchema,
  TASK_DEFAULT_SORT_KEY,
  TASK_DEFAULT_STATUS,
} from "@packages/contract";
import { inject, injectable } from "inversify";
import { v7 } from "uuid";

import type { Clock } from "../../shared/clock/clock";

import { CLOCK_TOKEN } from "../../shared/clock/clock.tokens";
import { NotFoundError } from "../../shared/errors/not-found.error";
import { PaginationMeta } from "../../shared/pagination/pagination-meta";
import { MembersService } from "../members";
import { SubtaskDepthError } from "./tasks.errors";
import { TasksRepository } from "./tasks.repository";

const TASK_SUBJECT = "Task";
const PARENT_SUBJECT = "Parent task";

@injectable()
export class TasksService {
  constructor(
    @inject(TasksRepository) private readonly repository: TasksRepository,
    @inject(CLOCK_TOKEN) private readonly clock: Clock,
    @inject(MembersService) private readonly members: MembersService,
  ) {}

  async list(input: TaskListInput): Promise<TaskPage> {
    const { items, itemCount } = await this.repository.list(input);
    return { data: items, meta: new PaginationMeta({ page: input.page, perPage: input.perPage, itemCount }) };
  }

  async create(input: TaskCreateInput): Promise<Task> {
    const parentId = input.parentId ?? null;
    if (parentId !== null) await this.assertParentCanHaveSubtasks(parentId);

    const assigneeId = input.assigneeId ?? null;
    if (assigneeId !== null) await this.members.get(assigneeId);

    const now = this.clock.now().toISOString();
    return this.repository.create({
      id: v7(),
      title: input.title,
      description: input.description ?? "",
      status: input.status,
      priority: input.priority,
      estimateMinutes: input.estimateMinutes ?? null,
      parentId,
      assigneeId,
      createdAt: now,
      updatedAt: now,
    });
  }

  // The items give the title and the description only; status, priority and assignee come from the parent as it is
  // now, there is no estimate. All items are stored in one transaction.
  async createSubtasks({ params, body }: TaskSubtasksCreateInput): Promise<Task[]> {
    const parent = await this.repository.findById(params.id);
    if (!parent) throw new NotFoundError(PARENT_SUBJECT);
    if (parent.parent !== null) throw new SubtaskDepthError();

    const now = this.clock.now().toISOString();

    return this.repository.createMany(body.items.map((item) => ({
      id: v7(),
      title: item.title,
      description: item.description,
      status: TASK_DEFAULT_STATUS,
      priority: parent.priority,
      estimateMinutes: null,
      parentId: parent.id,
      assigneeId: parent.assignee?.id ?? null,
      createdAt: now,
      updatedAt: now,
    })));
  }

  async get(id: string): Promise<Task> {
    const task = await this.repository.findById(id);
    if (!task) throw new NotFoundError(TASK_SUBJECT);

    return task;
  }

  // The task a decomposition works on: it must exist and be top-level (the same errors as creating a subtask).
  async getTopLevel(id: string): Promise<Task> {
    const task = await this.get(id);
    if (task.parent !== null) throw new SubtaskDepthError();

    return task;
  }

  // The direct subtasks of a task, oldest first. One page of the pagination maximum: a task with more subtasks than
  // that is read only up to it (the list is a hint for the agent, not a count).
  async listSubtasks(parentId: string): Promise<Task[]> {
    const { items } = await this.repository.list({
      page: 1,
      perPage: PAGINATION_MAX_PER_PAGE,
      sortKey: TASK_DEFAULT_SORT_KEY,
      sortOrder: paginationSortOrderSchema.enum.asc,
      parentId,
    });

    return items;
  }

  // What the daily plan considers: the member's open tasks (not `done`, subtasks included), at most `limit` of them in
  // a fixed order (see the repository), and how many open tasks the member has in all.
  async listOpenAssigned(assigneeId: string, limit: number): Promise<{ tasks: Task[]; openCount: number }> {
    const { items, itemCount } = await this.repository.listOpenByAssignee(assigneeId, limit);
    return { tasks: items, openCount: itemCount };
  }

  async update(id: string, body: TaskUpdateBody): Promise<Task> {
    if (typeof body.assigneeId === "string") await this.members.get(body.assigneeId);

    const task = await this.repository.update(id, {
      title: body.title,
      description: body.description,
      status: body.status,
      priority: body.priority,
      estimateMinutes: body.estimateMinutes,
      assigneeId: body.assigneeId,
      updatedAt: this.clock.now().toISOString(),
    });
    if (!task) throw new NotFoundError(TASK_SUBJECT);

    return task;
  }

  async delete(id: string): Promise<void> {
    const isDeleted = await this.repository.delete(id);
    if (!isDeleted) throw new NotFoundError(TASK_SUBJECT);
  }

  private async assertParentCanHaveSubtasks(parentId: string): Promise<void> {
    const parent = await this.repository.findById(parentId);
    if (!parent) throw new NotFoundError(PARENT_SUBJECT);
    if (parent.parent !== null) throw new SubtaskDepthError();
  }
}
