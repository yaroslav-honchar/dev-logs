import type { Task } from "@packages/contract";

import { DAILY_PLAN_MS_PER_DAY } from "./constants";

// The facts about a task the code computes, so the model never does arithmetic on dates (AC-BE-10). The same values
// go to the model from `list_tasks` and from `get_task`.
export interface TaskSignals {
  priority: Task["priority"];
  status: Task["status"];
  // Whole days since the task was created / since it was last changed.
  ageDays: number;
  daysSinceUpdate: number;
  // Whole minutes; null when the task has no estimate.
  estimateMinutes: number | null;
  isSubtask: boolean;
}

const wholeDaysBetween = (from: string, now: Date): number =>
  Math.max(0, Math.floor((now.getTime() - new Date(from).getTime()) / DAILY_PLAN_MS_PER_DAY));

export function computeSignals(task: Task, now: Date): TaskSignals {
  return {
    priority: task.priority,
    status: task.status,
    ageDays: wholeDaysBetween(task.createdAt, now),
    daysSinceUpdate: wholeDaysBetween(task.updatedAt, now),
    estimateMinutes: task.estimateMinutes,
    isSubtask: task.parent !== null,
  };
}
