"use client";

import { LayoutListIcon, SquareKanbanIcon } from "lucide-react";

import { TASK_VIEW_LABELS, TASK_VIEWS, type TaskView } from "../../../entities/task";
import { cn } from "../../../shared/lib";
import { Button } from "../../../shared/ui/button";

const VIEW_ICONS = {
  board: SquareKanbanIcon,
  list: LayoutListIcon,
} as const satisfies Record<TaskView, typeof LayoutListIcon>;

type TasksViewSwitchProps = {
  view: TaskView;
  onViewChange: (view: TaskView) => void;
};

// Board | List: both named in words, the current one is pressed (a fill and `aria-pressed`, not colour alone).
export const TasksViewSwitch = ({ view, onViewChange }: TasksViewSwitchProps) => {
  return (
    <div role="group" aria-label="View" className="bg-secondary flex h-8 items-center gap-0.5 rounded-md p-0.5">
      {TASK_VIEWS.map((choice) => {
        const Icon = VIEW_ICONS[choice];
        const isCurrent = choice === view;

        return (
          <Button
            key={choice}
            type="button"
            variant="ghost"
            aria-pressed={isCurrent}
            className={cn("h-7 gap-1.5 px-2", isCurrent && "bg-background shadow-card hover:bg-background font-semibold")}
            onClick={() => onViewChange(choice)}
          >
            <Icon aria-hidden="true" />
            {TASK_VIEW_LABELS[choice]}
          </Button>
        );
      })}
    </div>
  );
};
