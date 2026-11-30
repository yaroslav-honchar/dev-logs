import type { Task } from "@packages/contract";
import type { ReactNode } from "react";

import { cn } from "../../../shared/lib";
import { TaskFormat } from "../lib";
import { TaskLink } from "./task-link";
import { TaskMetaAssignee, TaskMetaEstimate, TaskMetaParent, TaskMetaPriority, TaskMetaProgress } from "./task-meta";
import { TaskStatusCircle } from "./task-status-circle";

type TaskCardProps = {
  task: Task;
  // The card's "⋯" button, drawn top right: visible on hover and on focus.
  menu?: ReactNode;
  // A change is being saved: the card still shows the saved values and is dimmed.
  isPending?: boolean;
  // Below the meta row: the saving / failure message of a change.
  notice?: ReactNode;
};

// A card of the board: user text as text (the title at most two lines, one line of the description), the title link
// covers the card and the parent link, the menu and the notice sit above it.
export const TaskCard = ({ task, menu, isPending = false, notice }: TaskCardProps) => {
  const description = TaskFormat.descriptionLine(task.description);

  return (
    <li
      aria-busy={isPending}
      className={cn(
        "bg-background hover:shadow-card group relative flex flex-col gap-1.5 rounded-[10px] border p-3 transition-shadow",
        isPending && "opacity-60",
      )}
    >
      {menu}
      <div className="flex items-start gap-2 pr-6">
        <TaskStatusCircle status={task.status} className="mt-px" />
        <TaskLink
          id={task.id}
          isSubtask={task.parent !== null}
          className={cn(
            "type-body line-clamp-2 min-w-0 wrap-anywhere after:absolute after:inset-0 after:rounded-[10px]",
            task.status === "done" && "text-muted-foreground",
          )}
        >
          {task.title}
        </TaskLink>
      </div>
      {description !== "" && <p className="text-muted-foreground type-callout truncate">{description}</p>}
      <div className="text-muted-foreground type-callout flex flex-wrap items-center gap-x-3 gap-y-1">
        <TaskMetaProgress task={task} />
        <TaskMetaPriority task={task} />
        <TaskMetaEstimate task={task} />
        <TaskMetaAssignee task={task} />
        <TaskMetaParent task={task} />
      </div>
      {notice}
    </li>
  );
};
