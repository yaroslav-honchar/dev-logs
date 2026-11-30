import type { Task } from "@packages/contract";

const TASK_DATE_OPTIONS = { dateStyle: "medium" } as const;
const TASK_DATE_TIME_OPTIONS = { dateStyle: "medium", timeStyle: "short" } as const;

export interface TaskSubtaskProgress {
  readonly text: string;
  readonly spoken: string;
}

// The server does not know the user's time zone: it prints UTC, the browser then shows its own zone.
export class TaskFormat {
  static date(iso: string, timeZone = "UTC"): string {
    return new Intl.DateTimeFormat("en-GB", { ...TASK_DATE_OPTIONS, timeZone }).format(new Date(iso));
  }

  static localDate(iso: string): string {
    return new Intl.DateTimeFormat("en-GB", TASK_DATE_OPTIONS).format(new Date(iso));
  }

  static dateTime(iso: string, timeZone = "UTC"): string {
    return new Intl.DateTimeFormat("en-GB", { ...TASK_DATE_TIME_OPTIONS, timeZone }).format(new Date(iso));
  }

  static localDateTime(iso: string): string {
    return new Intl.DateTimeFormat("en-GB", TASK_DATE_TIME_OPTIONS).format(new Date(iso));
  }

  // "2/3" and what a screen reader says for it; a task without subtasks has no progress at all (0004 Q-6).
  static subtaskProgress(task: Pick<Task, "subtaskCount" | "subtaskDoneCount">): TaskSubtaskProgress | undefined {
    if (task.subtaskCount === 0) return undefined;
    return {
      text: `${task.subtaskDoneCount}/${task.subtaskCount}`,
      spoken: `${task.subtaskDoneCount} of ${task.subtaskCount} subtasks done`,
    };
  }

  // The first line of the description that holds text, for a row or a card.
  static descriptionLine(description: string): string {
    return description.split("\n").find((line) => line.trim() !== "")?.trim() ?? "";
  }
}
