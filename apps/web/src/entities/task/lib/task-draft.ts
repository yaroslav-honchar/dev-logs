import type { Task, TaskCreateRequest, TaskPriority, TaskStatus, TaskUpdateRequest } from "@packages/contract";

import { TASK_DEFAULT_PRIORITY, TASK_DEFAULT_STATUS } from "@packages/contract";

// What the create and edit forms hold while the user types. A new task has no assignee unless one is chosen.
export type TaskDraft = {
  readonly title: string;
  readonly description: string;
  readonly status: TaskStatus;
  readonly priority: TaskPriority;
  readonly assigneeId: string | null;
};

export class TaskDrafts {
  // `status` presets the status (the "Add task" of a board column); the user can still change it.
  static empty(status: TaskStatus = TASK_DEFAULT_STATUS): TaskDraft {
    return { title: "", description: "", status, priority: TASK_DEFAULT_PRIORITY, assigneeId: null };
  }

  static from(task: Task): TaskDraft {
    const { title, description, status, priority, assignee } = task;

    return { title, description, status, priority, assigneeId: assignee?.id ?? null };
  }

  static toCreateRequest(draft: TaskDraft, parentId?: string): TaskCreateRequest {
    return {
      title: draft.title,
      description: draft.description,
      status: draft.status,
      priority: draft.priority,
      assigneeId: draft.assigneeId,
      ...(parentId === undefined ? {} : { parentId }),
    };
  }

  // Only what the user changed, so an edit never overwrites another person's change to a field it did not touch.
  // `undefined` when nothing changed.
  static toUpdateBody(draft: TaskDraft, task: Task): TaskUpdateRequest["body"] | undefined {
    const body: TaskUpdateRequest["body"] = {
      ...(draft.title.trim() === task.title ? {} : { title: draft.title }),
      ...(draft.description === task.description ? {} : { description: draft.description }),
      ...(draft.status === task.status ? {} : { status: draft.status }),
      ...(draft.priority === task.priority ? {} : { priority: draft.priority }),
      ...(draft.assigneeId === (task.assignee?.id ?? null) ? {} : { assigneeId: draft.assigneeId }),
    };

    return Object.keys(body).length === 0 ? undefined : body;
  }
}
