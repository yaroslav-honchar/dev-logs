import type { AiDailyPlanTask } from "@packages/contract";

import { TaskLink, TaskPriorityBadge, TaskStatusBadge } from "../../../entities/task";
import { DAILY_PLAN_UI_LABELS } from "../config/daily-plan.constants";

type DailyPlanTaskProps = {
  task: AiDailyPlanTask;
  // The model's words about the task, shown as plain text.
  explanationLabel: string;
  explanation: string;
};

// One entry: the saved title as a link to the task's modal, its status and priority, and the model's words as text.
export const DailyPlanTask = ({ task, explanationLabel, explanation }: DailyPlanTaskProps) => {
  return (
    <li className="border-b py-3 pl-1 marker:font-semibold marker:text-muted-foreground">
      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <TaskLink id={task.id} isSubtask={task.parent !== null} className="type-heading wrap-anywhere hover:underline">
            {task.title}
          </TaskLink>
          <TaskStatusBadge status={task.status} />
          <TaskPriorityBadge priority={task.priority} />
        </div>
        {task.parent !== null && (
          <p className="type-callout text-muted-foreground wrap-anywhere">
            {DAILY_PLAN_UI_LABELS.subtaskOf} {task.parent.title}
          </p>
        )}
        <p className="type-body whitespace-pre-wrap wrap-anywhere">
          <span className="sr-only">{explanationLabel}: </span>
          {explanation}
        </p>
      </div>
    </li>
  );
};
