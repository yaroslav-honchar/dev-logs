import type { Task } from "@packages/contract";

import { TASK_UNASSIGNED_FILTER } from "@packages/contract";

import { TASK_ASSIGNEE_MINE } from "../config/task.constants";
import { type TaskListOptions } from "./task-list-options";

// Whether a task would be in the result of the list options (page and sort aside): the screen tells the user that a
// task they just created is hidden by the filters. Search is a case-insensitive part of the title or description.
export class TaskListMatch {
  static includes(task: Task, options: TaskListOptions, viewerId: string): boolean {
    return TaskListMatch.matchesStatus(task, options) && TaskListMatch.matchesAssignee(task, options, viewerId)
      && TaskListMatch.matchesSearch(task, options);
  }

  private static matchesStatus(task: Task, options: TaskListOptions): boolean {
    return options.status === undefined || task.status === options.status;
  }

  private static matchesAssignee(task: Task, options: TaskListOptions, viewerId: string): boolean {
    if (options.assignee === undefined) return true;
    if (options.assignee === TASK_UNASSIGNED_FILTER) return task.assignee === null;
    const memberId = options.assignee === TASK_ASSIGNEE_MINE ? viewerId : options.assignee;

    return task.assignee?.id === memberId;
  }

  private static matchesSearch(task: Task, options: TaskListOptions): boolean {
    if (options.search === undefined) return true;
    const needle = options.search.toLowerCase();

    return task.title.toLowerCase().includes(needle) || task.description.toLowerCase().includes(needle);
  }
}
