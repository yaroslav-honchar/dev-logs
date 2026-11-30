import type { TaskLevelHint } from "../model";

export class TaskModalLevel {
  // A subtask has no subtasks, so a task known to be one is not asked for them. With no hint for this task (a shared
  // link, a reload) the level is unknown: both reads start together.
  static wantsSubtasks(hint: TaskLevelHint | null, id: string): boolean {
    return !(hint !== null && hint.id === id && hint.isSubtask);
  }
}
