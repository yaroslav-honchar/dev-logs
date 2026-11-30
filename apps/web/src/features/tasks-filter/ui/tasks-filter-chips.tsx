"use client";

import { XIcon } from "lucide-react";

import { TASK_PERIOD_LABELS, TASK_STATUS_LABELS, type TaskListOptions } from "../../../entities/task";
import { TasksFilterRules } from "../model";
import { TasksAssigneeName } from "./tasks-assignee-filter";

type TasksFilterChipsProps = {
  options: TaskListOptions;
  onOptionsChange: (options: TaskListOptions) => void;
  // Off on the board: a status in the address is kept but not shown.
  canFilterByStatus?: boolean;
};

// The options that differ from the defaults stay visible under the title, each one removable.
export const TasksFilterChips = ({ options, onOptionsChange, canFilterByStatus = true }: TasksFilterChipsProps) => {
  const chips = TasksFilterRules.chips(options, canFilterByStatus);

  if (chips.length === 0) return null;
  return (
    <ul aria-label="Active options" className="flex flex-wrap items-center gap-2">
      {chips.map((id) => (
        <li key={id} className="bg-secondary type-callout inline-flex h-6 max-w-full items-center gap-1 rounded-full pr-1 pl-2.5">
          <span className="truncate">
            {id === "status" && options.status !== undefined && `Status: ${TASK_STATUS_LABELS[options.status]}`}
            {id === "assignee" && (
              <>
                Assignee:
                {" "}
                <TasksAssigneeName assignee={options.assignee} />
              </>
            )}
            {id === "period" && TASK_PERIOD_LABELS[options.period]}
          </span>
          <button
            type="button"
            aria-label={`Remove option: ${id}`}
            className="hover:bg-foreground/10 focus-visible:ring-ring/50 inline-flex size-4 shrink-0 items-center justify-center rounded-full outline-none focus-visible:ring-[3px]"
            onClick={() => onOptionsChange(TasksFilterRules.removeChip(options, id))}
          >
            <XIcon aria-hidden="true" className="size-3" />
          </button>
        </li>
      ))}
    </ul>
  );
};
