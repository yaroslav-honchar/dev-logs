import type { Task, TaskPriority, TaskStatus, TaskUpdateRequest } from "@packages/contract";

// One field changed from a card's menu.
export type TaskChange =
  | { readonly field: "status"; readonly value: TaskStatus }
  | { readonly field: "priority"; readonly value: TaskPriority }
  | { readonly field: "assigneeId"; readonly value: string | null };

export class TaskChanges {
  // Only the field the user picked, and only when it differs from what the card shows: choosing the current value sends
  // nothing (`undefined`), so another person's change to the other fields is never overwritten.
  static toBody(task: Task, change: TaskChange): TaskUpdateRequest["body"] | undefined {
    if (TaskChanges.current(task, change.field) === change.value) return undefined;
    return { [change.field]: change.value };
  }

  static current(task: Task, field: TaskChange["field"]): string | null {
    return field === "assigneeId" ? (task.assignee?.id ?? null) : task[field];
  }
}
