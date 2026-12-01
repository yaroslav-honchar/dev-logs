import type { Task, TaskCreateRequest, TaskPriority, TaskStatus, TaskUpdateRequest } from "@packages/contract";

import { TASK_DEFAULT_PRIORITY, TASK_DEFAULT_STATUS } from "@packages/contract";

import { TaskEstimate } from "./task-estimate";

// What the create and edit forms hold while the user types. A new task has no assignee unless one is chosen.
export type TaskDraft = {
  readonly title: string;
  readonly description: string;
  readonly status: TaskStatus;
  readonly priority: TaskPriority;
  readonly assigneeId: string | null;
  // The estimate as typed ("1d 4h"); empty means none. The form checks it before a save.
  readonly estimate: string;
};

export class TaskDrafts {
  // `status` presets the status (the "Add task" of a board column); the user can still change it.
  static empty(status: TaskStatus = TASK_DEFAULT_STATUS): TaskDraft {
    return { title: "", description: "", status, priority: TASK_DEFAULT_PRIORITY, assigneeId: null, estimate: "" };
  }

  static from(task: Task): TaskDraft {
    const { title, description, status, priority, assignee, estimateMinutes } = task;
    const estimate = estimateMinutes === null ? "" : TaskEstimate.format(estimateMinutes, { withTotal: false });

    return { title, description, status, priority, assigneeId: assignee?.id ?? null, estimate };
  }

  // Accept of a proposal: the title and the description are replaced, every other field stays as typed.
  static withProposal(draft: TaskDraft, proposal: { title: string; description: string }): TaskDraft {
    return { ...draft, title: proposal.title, description: proposal.description };
  }

  static toCreateRequest(draft: TaskDraft, parentId?: string): TaskCreateRequest {
    return {
      title: draft.title,
      description: draft.description,
      status: draft.status,
      priority: draft.priority,
      assigneeId: draft.assigneeId,
      estimateMinutes: TaskDrafts.estimateMinutes(draft.estimate),
      ...(parentId === undefined ? {} : { parentId }),
    };
  }

  // Only what the user changed, so an edit never overwrites another person's change to a field it did not touch.
  // `undefined` when nothing changed.
  static toUpdateBody(draft: TaskDraft, task: Task): TaskUpdateRequest["body"] | undefined {
    const estimateMinutes = TaskDrafts.estimateMinutes(draft.estimate);
    const body: TaskUpdateRequest["body"] = {
      ...(draft.title.trim() === task.title ? {} : { title: draft.title }),
      ...(draft.description === task.description ? {} : { description: draft.description }),
      ...(draft.status === task.status ? {} : { status: draft.status }),
      ...(draft.priority === task.priority ? {} : { priority: draft.priority }),
      ...(draft.assigneeId === (task.assignee?.id ?? null) ? {} : { assigneeId: draft.assigneeId }),
      // Emptying the field sends null (clears); an absent field would keep the stored estimate.
      ...(estimateMinutes === task.estimateMinutes ? {} : { estimateMinutes }),
    };

    return Object.keys(body).length === 0 ? undefined : body;
  }

  // Minutes of a typed estimate, null for none. The form lets only valid text through, so invalid also reads as none.
  private static estimateMinutes(text: string): number | null {
    const parsed = TaskEstimate.parse(text);

    return parsed.kind === "minutes" ? parsed.minutes : null;
  }
}
