import { TASK_MAX_ESTIMATE_MINUTES, taskCreateInputSchema } from "@packages/contract";

import type { TaskDraft } from "./task-draft";

import { TASK_HINTS } from "../config/task.labels";
import { TaskEstimate } from "./task-estimate";

export type TaskFieldHintSet = {
  readonly title?: string;
  readonly description?: string;
  readonly estimate?: string;
};

// The same limits as the API (title trimmed, 1 to 200; description up to 5000), asked of the contract schema; the API
// stays the real check.
export class TaskFieldHints {
  static check(draft: Pick<TaskDraft, "title" | "description" | "estimate">): TaskFieldHintSet {
    const estimate = TaskFieldHints.estimate(draft.estimate);
    const result = taskCreateInputSchema.safeParse({ title: draft.title, description: draft.description });

    if (result.success) return estimate;

    const failed = (field: string, code: string) => {
      return result.error.issues.some((issue) => issue.path[0] === field && issue.code === code);
    };

    return {
      ...(failed("title", "too_small") ? { title: TASK_HINTS.titleEmpty } : {}),
      ...(failed("title", "too_big") ? { title: TASK_HINTS.titleTooLong } : {}),
      ...(failed("description", "too_big") ? { description: TASK_HINTS.descriptionTooLong } : {}),
      ...estimate,
    };
  }

  private static estimate(text: string): TaskFieldHintSet {
    if (TaskEstimate.parse(text).kind !== "invalid") return {};

    const largest = TaskEstimate.format(TASK_MAX_ESTIMATE_MINUTES, { withTotal: false });

    return { estimate: `${TASK_HINTS.estimateInvalid} At most ${largest}.` };
  }

  // A hint goes when its field is edited, except the estimate's: it stays while the new text is still invalid, so the
  // example does not vanish on the first keystroke.
  static afterEdit(hints: TaskFieldHintSet, field: keyof TaskFieldHintSet, text: string): TaskFieldHintSet {
    if (field === "estimate" && TaskEstimate.parse(text).kind === "invalid") return hints;

    return { ...hints, [field]: undefined };
  }

  static isValid(hints: TaskFieldHintSet): boolean {
    return hints.title === undefined && hints.description === undefined && hints.estimate === undefined;
  }
}
