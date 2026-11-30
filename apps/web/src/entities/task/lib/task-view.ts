import { TASK_VIEW_DEFAULT, TASK_VIEW_PARAM, TASK_VIEWS, type TaskView } from "../config/task.views";

// The view as it lives in the address: an unknown value is the board, silently, and the default writes nothing.
export class TaskViews {
  static read(params: URLSearchParams): TaskView {
    return TASK_VIEWS.find((view) => view === params.get(TASK_VIEW_PARAM)) ?? TASK_VIEW_DEFAULT;
  }

  // The same parameters with the view set (or removed for the default).
  static write(params: URLSearchParams, view: TaskView): URLSearchParams {
    const next = new URLSearchParams(params);

    if (view === TASK_VIEW_DEFAULT) next.delete(TASK_VIEW_PARAM);
    else next.set(TASK_VIEW_PARAM, view);
    return next;
  }
}
