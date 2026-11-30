import type { Task } from "@packages/contract";

import { cn } from "../../../shared/lib";
import { TaskFormat } from "../lib";
import { TaskLink } from "./task-link";
import { TaskMetaAssignee, TaskMetaParent, TaskMetaPriority, TaskMetaProgress } from "./task-meta";
import { TaskStatusCircle } from "./task-status-circle";

type TaskCardProps = {
  task: Task;
};

// A card of the board: user text as text (the title at most two lines, one line of the description), the title link
// covers the card and the parent link sits above it.
export const TaskCard = ({ task }: TaskCardProps) => {
  const description = TaskFormat.descriptionLine(task.description);

  return (
    <li className="bg-background hover:shadow-card relative flex flex-col gap-1.5 rounded-[10px] border p-3 transition-shadow">
      <div className="flex items-start gap-2">
        <TaskStatusCircle status={task.status} className="mt-px" />
        <TaskLink
          id={task.id}
          isSubtask={task.parent !== null}
          className={cn(
            "type-body line-clamp-2 min-w-0 break-words after:absolute after:inset-0 after:rounded-[10px]",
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
        <TaskMetaAssignee task={task} />
        <TaskMetaParent task={task} />
      </div>
    </li>
  );
};
