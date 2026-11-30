const TASK_DATE_OPTIONS = { dateStyle: "medium" } as const;
const TASK_DATE_TIME_OPTIONS = { dateStyle: "medium", timeStyle: "short" } as const;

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

  static subtasks(count: number): string {
    if (count === 0) return "No subtasks";
    return count === 1 ? "1 subtask" : `${count} subtasks`;
  }
}
