import { TASK_UNASSIGNED_FILTER } from "@packages/contract";

import {
  TASK_ASSIGNEE_MINE,
  TASK_LIST_DEFAULT_OPTIONS,
  TASK_VIEW_DEFAULT,
  TaskListOptionsCodec,
  TaskViews,
  type TaskAssigneeFilter,
  type TaskView,
} from "../../../entities/task";
import {
  APP_SIDEBAR_BREADCRUMB_TASKS,
  APP_SIDEBAR_DAILY_PLAN_PATH,
  APP_SIDEBAR_MEMBERS_PATH,
  APP_SIDEBAR_TASKS_PATH,
} from "../config/app-sidebar.constants";

export type SidebarItemId = "all-tasks" | "my-tasks" | "unassigned" | "daily-plan" | "members";

export type SidebarItem = {
  readonly id: SidebarItemId;
  readonly label: string;
  readonly href: string;
};

const TASK_ITEMS: readonly { id: SidebarItemId; label: string; assignee: TaskAssigneeFilter | undefined }[] = [
  { id: "all-tasks", label: "All tasks", assignee: undefined },
  { id: "my-tasks", label: "My tasks", assignee: TASK_ASSIGNEE_MINE },
  { id: "unassigned", label: "Unassigned", assignee: TASK_UNASSIGNED_FILTER },
];

export class SidebarItems {
  // A task item opens the list with its assignee option and every other option at its default (Q-4); the view the
  // user is in is kept (the default board writes nothing).
  static items(view: TaskView = TASK_VIEW_DEFAULT): readonly SidebarItem[] {
    return [
      ...TASK_ITEMS.map(({ id, label, assignee }) => ({ id, label, href: SidebarItems.tasksHref(assignee, view) })),
      { id: "daily-plan", label: "Daily plan", href: APP_SIDEBAR_DAILY_PLAN_PATH },
      { id: "members", label: "Members", href: APP_SIDEBAR_MEMBERS_PATH },
    ];
  }

  // The item of the screen being shown, if any: a member picked by name, a task page or any other address marks none.
  static current(pathname: string, params: URLSearchParams): SidebarItemId | undefined {
    if (pathname === APP_SIDEBAR_MEMBERS_PATH) return "members";
    if (pathname === APP_SIDEBAR_DAILY_PLAN_PATH) return "daily-plan";
    if (pathname !== APP_SIDEBAR_TASKS_PATH) return undefined;
    const { assignee } = TaskListOptionsCodec.read(params);

    return TASK_ITEMS.find((item) => item.assignee === assignee)?.id;
  }

  // The last crumb of the window toolbar: the tasks are "Tasks" unless an assignee item is the current one.
  static breadcrumb(pathname: string, params: URLSearchParams): string {
    const id = SidebarItems.current(pathname, params);

    if (id === undefined || id === "all-tasks") return APP_SIDEBAR_BREADCRUMB_TASKS;
    return SidebarItems.items().find((item) => item.id === id)?.label ?? APP_SIDEBAR_BREADCRUMB_TASKS;
  }

  private static tasksHref(assignee: TaskAssigneeFilter | undefined, view: TaskView): string {
    const options = TaskListOptionsCodec.write({ ...TASK_LIST_DEFAULT_OPTIONS, assignee });
    const query = TaskViews.write(options, view).toString();

    return query === "" ? APP_SIDEBAR_TASKS_PATH : `${APP_SIDEBAR_TASKS_PATH}?${query}`;
  }
}
