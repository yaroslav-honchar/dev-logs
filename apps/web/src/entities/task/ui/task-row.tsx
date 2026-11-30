import type { Task } from "@packages/contract";
import type { ReactNode } from "react";

import { CalendarIcon, CornerDownRightIcon, FlagIcon, ListChecksIcon, UserXIcon } from "lucide-react";

import { cn } from "../../../shared/lib";
import { Avatar } from "../../../shared/ui/avatar";
import { TASK_PRIORITY_ACCENTS, TASK_PRIORITY_NAMES, TASK_STATUS_ACCENTS, TASK_STATUS_LABELS } from "../config";
import { TaskFormat } from "../lib";
import { TaskDate } from "./task-date";
import { TaskLink } from "./task-link";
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
              "type-body break-words after:absolute after:inset-0 after:rounded-lg",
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
  const progress = TaskFormat.subtaskProgress(task);

  return (
    <div className="text-muted-foreground type-callout mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1">
      {progress !== undefined && (
        <MetaItem icon={<ListChecksIcon />}>
          <span aria-hidden="true">{progress.text}</span>
          <span className="sr-only">{progress.spoken}</span>
        </MetaItem>
      )}
      <MetaItem icon={<FlagIcon className={TASK_PRIORITY_ACCENTS[task.priority].ink} />}>
        {TASK_PRIORITY_NAMES[task.priority]}
        <span className="sr-only"> priority</span>
      </MetaItem>
      <MetaItem icon={<span className={cn("size-1.5 rounded-full bg-current", TASK_STATUS_ACCENTS[task.status].ink)} />}>
        {TASK_STATUS_LABELS[task.status]}
      </MetaItem>
      {task.assignee === null
        ? <MetaItem icon={<UserXIcon />}>Unassigned</MetaItem>
        : (
            <MetaItem icon={<Avatar name={task.assignee.name} seed={task.assignee.id} />}>
              <span className="sr-only">Assignee </span>
              <span className="break-words">{task.assignee.name}</span>
            </MetaItem>
          )}
      <MetaItem icon={<CalendarIcon />}>
        <span className="sr-only">Created </span>
        <TaskDate iso={task.createdAt} />
      </MetaItem>
      {showParent && task.parent !== null && (
        <MetaItem icon={<CornerDownRightIcon />}>
          <span className="sr-only">Subtask of </span>
          <TaskLink id={task.parent.id} isSubtask={false} className="relative z-10 break-words underline-offset-2 hover:underline">
            {task.parent.title}
          </TaskLink>
        </MetaItem>
      )}
    </div>
  );
};

const MetaItem = ({ icon, children }: { icon: ReactNode; children: ReactNode }) => {
  return (
    <span className="inline-flex min-w-0 items-center gap-1 [&>svg]:size-3.5 [&>svg]:shrink-0">
      {icon}
      {children}
    </span>
  );
};
