import { TASK_UNASSIGNED_FILTER } from "@packages/contract";

import { TASK_ASSIGNEE_MINE, type TaskListOptions } from "../../../entities/task";
import { TASKS_PAGE_TITLES } from "../config/tasks-page.constants";

export class TasksPageTitle {
  // The title follows the assignee option the sidebar sets; a member picked by name keeps "Tasks".
  static of(options: Pick<TaskListOptions, "assignee">): string {
    if (options.assignee === TASK_ASSIGNEE_MINE) return TASKS_PAGE_TITLES.mine;
    if (options.assignee === TASK_UNASSIGNED_FILTER) return TASKS_PAGE_TITLES.unassigned;
    return TASKS_PAGE_TITLES.all;
  }
}
