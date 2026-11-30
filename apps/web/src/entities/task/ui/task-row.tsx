import type { Task } from "@packages/contract";

import Link from "next/link";

import { TaskFormat } from "../lib";
import { TaskDate } from "./task-date";
import { TaskPriorityBadge } from "./task-priority";
import { TaskStatusBadge } from "./task-status";

// Titles and names are user text: rendered as text, long unbroken words wrap instead of widening the page.
export function TaskRow({ task }: { task: Task }) {
  return (
    <li className="flex flex-col gap-1.5 px-4 py-3">
      <Link href={`/tasks/${task.id}`} className="font-medium break-words underline-offset-2 hover:underline">{task.title}</Link>
      {task.parent !== null && (
        <span className="text-muted-foreground text-sm break-words">
          Subtask of
          {" "}
          <Link href={`/tasks/${task.parent.id}`} className="text-foreground underline underline-offset-2">
            {task.parent.title}
          </Link>
        </span>
      )}
      <div className="text-muted-foreground flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm">
        <TaskStatusBadge status={task.status} />
        <TaskPriorityBadge priority={task.priority} />
        <span className="break-words">{task.assignee === null ? "Unassigned" : `Assignee: ${task.assignee.name}`}</span>
        <span>
          Created
          {" "}
          <TaskDate iso={task.createdAt} />
        </span>
        {task.parent === null && <span>{TaskFormat.subtasks(task.subtaskCount)}</span>}
      </div>
    </li>
  );
}
