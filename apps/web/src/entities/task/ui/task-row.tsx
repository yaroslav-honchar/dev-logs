import type { Task } from "@packages/contract";

import { CalendarIcon } from "lucide-react";

import { cn } from "../../../shared/lib";
import { TASK_STATUS_ACCENTS, TASK_STATUS_LABELS } from "../config";
import { TaskFormat } from "../lib";
import { TaskDate } from "./task-date";
import { TaskLink } from "./task-link";
import {
  TaskMetaAssignee,
  TaskMetaEstimate,
  TaskMetaItem,
  TaskMetaParent,
  TaskMetaPriority,
  TaskMetaProgress,
} from "./task-meta";
import { TaskStatusCircle } from "./task-status-circle";

type TaskRowProps = {
  task: Task;
  showParent?: boolean;
};

// Titles and names are user text: rendered as text, long unbroken words wrap instead of widening the page. The title
// link covers the whole row; the parent link sits above it.
export const TaskRow = ({ task, showParent = true }: TaskRowProps) => {
  const description = TaskFormat.descriptionLine(task.description);

  return (
    <li className="relative after:absolute after:right-0 after:bottom-0 after:left-9 after:h-px after:bg-border">
      <div className="hover:bg-accent flex items-start gap-3 rounded-lg px-2 py-3">
        <TaskStatusCircle status={task.status} className="mt-px" />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <TaskLink
            id={task.id}
            isSubtask={task.parent !== null}
            className={cn(
              "type-body wrap-anywhere after:absolute after:inset-0 after:rounded-lg",
              task.status === "done" && "text-muted-foreground",
            )}
          >
            {task.title}
          </TaskLink>
          {description !== "" && <p className="text-muted-foreground type-callout truncate">{description}</p>}
          <TaskRowMeta task={task} showParent={showParent} />
        </div>
      </div>
    </li>
  );
};

const TaskRowMeta = ({ task, showParent }: { task: Task; showParent: boolean }) => {
  return (
    <div className="text-muted-foreground type-callout mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1">
      <TaskMetaProgress task={task} />
      <TaskMetaPriority task={task} />
      <TaskMetaItem icon={<span className={cn("size-1.5 rounded-full bg-current", TASK_STATUS_ACCENTS[task.status].ink)} />}>
        {TASK_STATUS_LABELS[task.status]}
      </TaskMetaItem>
      <TaskMetaAssignee task={task} />
      <TaskMetaEstimate task={task} />
      <TaskMetaItem icon={<CalendarIcon />}>
        <span className="sr-only">Created </span>
        <TaskDate iso={task.createdAt} />
      </TaskMetaItem>
      {showParent && <TaskMetaParent task={task} />}
    </div>
  );
};
