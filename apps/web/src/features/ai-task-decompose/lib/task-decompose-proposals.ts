import type { AiTaskDecompositionProposal } from "@packages/contract";

import { taskSubtaskCreateItemSchema } from "@packages/contract";

import { TASK_DECOMPOSE_FIELD_MESSAGES, TASK_DECOMPOSE_UI_LABELS } from "../config/task-decompose.constants";

// One proposal in the editable list. The key is made once when the list arrives and never changes, so the accordion
// and the focus follow the proposal when another one is removed (an array index would not).
export type TaskDecomposeItem = { readonly key: string; readonly title: string; readonly description: string };

export type TaskDecomposeItemField = "title" | "description";

export type TaskDecomposeItemErrors = Partial<Record<TaskDecomposeItemField, string>>;

// The body of the create request: the trimmed values the contract accepts.
export type TaskDecomposeCreateItem = { readonly title: string; readonly description: string };

export class TaskDecomposeItems {
  static fromProposals(proposals: readonly AiTaskDecompositionProposal[], nextKey: () => string): TaskDecomposeItem[] {
    return proposals.map((proposal) => ({ key: nextKey(), title: proposal.title, description: proposal.description }));
  }

  static edit(
    items: readonly TaskDecomposeItem[],
    key: string,
    field: TaskDecomposeItemField,
    value: string,
  ): TaskDecomposeItem[] {
    return items.map((item) => (item.key === key ? { ...item, [field]: value } : item));
  }

  static remove(items: readonly TaskDecomposeItem[], key: string): TaskDecomposeItem[] {
    return items.filter((item) => item.key !== key);
  }

  // The contract's own item schema decides; the message is chosen by the issue code, never by the schema's text.
  static errors(item: TaskDecomposeItem): TaskDecomposeItemErrors {
    const parsed = taskSubtaskCreateItemSchema.safeParse({ title: item.title, description: item.description });
    const errors: { title?: string; description?: string } = {};

    if (parsed.success) return errors;

    for (const issue of parsed.error.issues) {
      const field = issue.path[0];

      if (field === "title" && errors.title === undefined) errors.title = TaskDecomposeItems.titleMessage(issue.code);

      if (field === "description" && errors.description === undefined) {
        errors.description = TaskDecomposeItems.descriptionMessage(issue.code);
      }
    }

    return errors;
  }

  static isValid(item: TaskDecomposeItem): boolean {
    return taskSubtaskCreateItemSchema.safeParse({ title: item.title, description: item.description }).success;
  }

  // "Accept" is possible with at least one kept proposal and no edit error.
  static canAccept(items: readonly TaskDecomposeItem[]): boolean {
    return items.length > 0 && items.every((item) => TaskDecomposeItems.isValid(item));
  }

  // The kept proposals with their edits, in list order; undefined when "Accept" is not possible.
  static payload(items: readonly TaskDecomposeItem[]): TaskDecomposeCreateItem[] | undefined {
    if (!TaskDecomposeItems.canAccept(items)) return undefined;
    return items.map((item) => {
      const parsed = taskSubtaskCreateItemSchema.parse({ title: item.title, description: item.description });

      return { title: parsed.title, description: parsed.description };
    });
  }

  // The accept button's words: "Create 3 subtasks", "Create 1 subtask".
  static acceptLabel(count: number): string {
    const noun = count === 1 ? TASK_DECOMPOSE_UI_LABELS.subtaskOne : TASK_DECOMPOSE_UI_LABELS.subtaskMany;

    return `${TASK_DECOMPOSE_UI_LABELS.createVerb} ${count} ${noun}`;
  }

  // The remove button's accessible name; a blank title still gets a readable name.
  static removeLabel(item: TaskDecomposeItem): string {
    return `${TASK_DECOMPOSE_UI_LABELS.removePrefix} ${item.title.trim() === "" ? TASK_DECOMPOSE_UI_LABELS.untitledRemove : item.title}`;
  }

  private static titleMessage(code: string): string {
    if (code === "too_small") return TASK_DECOMPOSE_FIELD_MESSAGES.titleEmpty;
    if (code === "too_big") return TASK_DECOMPOSE_FIELD_MESSAGES.titleTooLong;
    return TASK_DECOMPOSE_FIELD_MESSAGES.invalid;
  }

  private static descriptionMessage(code: string): string {
    return code === "too_big" ? TASK_DECOMPOSE_FIELD_MESSAGES.descriptionTooLong : TASK_DECOMPOSE_FIELD_MESSAGES.invalid;
  }
}
