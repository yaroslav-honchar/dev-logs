import { taskCreateInputSchema } from "@packages/contract";

import type { TaskDraft } from "./task-draft";

import { TASK_HINTS } from "../config/task.labels";

export type TaskFieldHintSet = {
  readonly title?: string;
  readonly description?: string;
};

// The same limits as the API (title trimmed, 1 to 200; description up to 5000), asked of the contract schema; the API
// stays the real check.
export class TaskFieldHints {
  static check(draft: Pick<TaskDraft, "title" | "description">): TaskFieldHintSet {
    const result = taskCreateInputSchema.safeParse({ title: draft.title, description: draft.description });

    if (result.success) return {};

    const failed = (field: string, code: string) => {
      return result.error.issues.some((issue) => issue.path[0] === field && issue.code === code);
    };

    return {
      ...(failed("title", "too_small") ? { title: TASK_HINTS.titleEmpty } : {}),
      ...(failed("title", "too_big") ? { title: TASK_HINTS.titleTooLong } : {}),
      ...(failed("description", "too_big") ? { description: TASK_HINTS.descriptionTooLong } : {}),
    };
  }

  static isValid(hints: TaskFieldHintSet): boolean {
    return hints.title === undefined && hints.description === undefined;
  }
}
