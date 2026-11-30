import type { TaskStatus } from "@packages/contract";

import { cn } from "../../../shared/lib";
import { TASK_STATUS_ACCENTS, TASK_STATUS_LABELS } from "../config";
import { TaskStatusCircle } from "./task-status-circle";

type TaskColumnHeadProps = {
  status: TaskStatus;
  // The full number of tasks of the column; unknown while it loads or after it failed.
  count?: number;
  headingId: string;
};

// The head of a board column: the status mark and word, the count, and a 2 px line in the status accent.
export const TaskColumnHead = ({ status, count, headingId }: TaskColumnHeadProps) => {
  return (
    <div className="flex flex-col">
      <h2 id={headingId} tabIndex={-1} className="type-heading flex h-10 items-center gap-2">
        <TaskStatusCircle status={status} />
        {TASK_STATUS_LABELS[status]}
        {count !== undefined && (
          <span className="text-muted-foreground type-body font-normal">
            {count}
            <span className="sr-only">{count === 1 ? " task" : " tasks"}</span>
          </span>
        )}
      </h2>
      <div aria-hidden="true" className={cn("h-0.5 rounded-full bg-current", TASK_STATUS_ACCENTS[status].ink)} />
    </div>
  );
};
