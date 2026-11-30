import type { Task } from "@packages/contract";
import type { ReactNode } from "react";

import { ClockIcon, CornerDownRightIcon, FlagIcon, ListChecksIcon, UserXIcon } from "lucide-react";

import { Avatar } from "../../../shared/ui/avatar";
import { TASK_PRIORITY_ACCENTS, TASK_PRIORITY_NAMES } from "../config";
import { TaskEstimate, TaskFormat } from "../lib";
import { TaskLink } from "./task-link";

type TaskMetaItemProps = {
  icon: ReactNode;
  children: ReactNode;
};

// The small facts under a title, shared by the list's rows and the board's cards: an icon and a word each.
export const TaskMetaItem = ({ icon, children }: TaskMetaItemProps) => {
  return (
    <span className="inline-flex min-w-0 items-center gap-1 [&>svg]:size-3.5 [&>svg]:shrink-0">
      {icon}
      {children}
    </span>
  );
};

// Nothing at all for a task without subtasks.
export const TaskMetaProgress = ({ task }: { task: Task }) => {
  const progress = TaskFormat.subtaskProgress(task);

  if (progress === undefined) return null;
  return (
    <TaskMetaItem icon={<ListChecksIcon />}>
      <span aria-hidden="true">{progress.text}</span>
      <span className="sr-only">{progress.spoken}</span>
    </TaskMetaItem>
  );
};

export const TaskMetaPriority = ({ task }: { task: Task }) => {
  return (
    <TaskMetaItem icon={<FlagIcon className={TASK_PRIORITY_ACCENTS[task.priority].ink} />}>
      {TASK_PRIORITY_NAMES[task.priority]}
      <span className="sr-only"> priority</span>
    </TaskMetaItem>
  );
};

export const TaskMetaAssignee = ({ task }: { task: Task }) => {
  if (task.assignee === null) return <TaskMetaItem icon={<UserXIcon />}>Unassigned</TaskMetaItem>;
  return (
    <TaskMetaItem icon={<Avatar name={task.assignee.name} seed={task.assignee.id} />}>
      <span className="sr-only">Assignee </span>
      <span className="wrap-anywhere">{task.assignee.name}</span>
    </TaskMetaItem>
  );
};

// A subtask names its parent; the link sits above the card's or row's covering title link.
export const TaskMetaParent = ({ task }: { task: Task }) => {
  if (task.parent === null) return null;
  return (
    <TaskMetaItem icon={<CornerDownRightIcon />}>
      <span className="sr-only">Subtask of </span>
      <TaskLink id={task.parent.id} isSubtask={false} className="relative z-10 wrap-anywhere underline-offset-2 hover:underline">
        {task.parent.title}
      </TaskLink>
    </TaskMetaItem>
  );
};

// Nothing at all for a task without an estimate. "Est." is the visible label, spoken as "Estimate".
export const TaskMetaEstimate = ({ task }: { task: Task }) => {
  if (task.estimateMinutes === null) return null;
  return (
    <TaskMetaItem icon={<ClockIcon />}>
      <span aria-hidden="true">Est.</span>
      <span className="sr-only">Estimate </span>
      {TaskEstimate.format(task.estimateMinutes)}
    </TaskMetaItem>
  );
};
