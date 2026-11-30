import { TASK_PERIOD_ALL, TASK_PERIOD_DEFAULT, TASK_PERIODS, type TaskPeriod } from "../config/task.periods";

const MILLISECONDS_PER_DAY = 86_400_000;

export class TaskPeriods {
  // A value that is not a period is the default, silently (as every other option of the address).
  static read(value: string | null | undefined): TaskPeriod {
    return TASK_PERIODS.find((period) => period === value) ?? TASK_PERIOD_DEFAULT;
  }

  static isPeriod(value: string | null | undefined): value is TaskPeriod {
    return TASK_PERIODS.some((period) => period === value);
  }

  // The start of the UTC day `n` days before `now`: the same value all day, so the server prefetch and the browser's
  // request agree and the pages of a list do not shift while the user pages through it. "all" has no start.
  static createdFrom(period: TaskPeriod, now: Date): string | undefined {
    if (period === TASK_PERIOD_ALL) return undefined;
    const start = now.getTime() - Number(period) * MILLISECONDS_PER_DAY;

    return new Date(Math.floor(start / MILLISECONDS_PER_DAY) * MILLISECONDS_PER_DAY).toISOString();
  }
}
