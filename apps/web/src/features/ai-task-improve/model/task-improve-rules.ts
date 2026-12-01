import {
  AI_TASK_IMPROVEMENT_MIN_DESCRIPTION_LENGTH,
  AI_TASK_IMPROVEMENT_MIN_TITLE_LENGTH,
  TASK_MAX_DESCRIPTION_LENGTH,
  TASK_MAX_TITLE_LENGTH,
} from "@packages/contract";

// The same limits the API checks (text trimmed, minimum and maximum length), from the contract's constants, so the
// action is on exactly when a request would pass the API's validation.
export class TaskImproveRules {
  static canImprove(title: string, description: string): boolean {
    const titleLength = title.trim().length;
    const descriptionLength = description.trim().length;

    return titleLength >= AI_TASK_IMPROVEMENT_MIN_TITLE_LENGTH
      && titleLength <= TASK_MAX_TITLE_LENGTH
      && descriptionLength >= AI_TASK_IMPROVEMENT_MIN_DESCRIPTION_LENGTH
      && descriptionLength <= TASK_MAX_DESCRIPTION_LENGTH;
  }
}
