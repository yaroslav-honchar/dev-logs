"use client";

import type { Task } from "@packages/contract";

import Link from "next/link";

import {
  TaskDate,
  TaskNotFound,
  TaskPriorityBadge,
  TaskRow,
  TaskSubtasksQuery,
  TaskStatusBadge,
  useSubtasks,
  useTask,
} from "../../../entities/task";
import { TaskCreateButton } from "../../../features/task-create";
import { TaskDeleteButton } from "../../../features/task-delete";
import { TaskEditButton } from "../../../features/task-edit";
import { toBffFailure } from "../../../shared/bff";
import { RetryAlert } from "../../../shared/ui/retry-alert";
import { Skeleton } from "../../../shared/ui/skeleton";

interface TaskDetailsProps {
  id: string;
  // The parent's id for a deleted subtask (the page goes back to it), `null` for a top-level task.
  onDeleted: (parentId: string | null) => void;
}

export function TaskDetails({ id, onDeleted }: TaskDetailsProps) {
  const query = useTask(id);
  if (query.isPending) return <TaskDetailsSkeleton />;
  if (query.isError) {
    const failure = toBffFailure(query.error);
    if (failure.code === "NOT_FOUND") return <TaskNotFound />;
    return <RetryAlert message={failure.message} isRetrying={query.isFetching} onRetry={() => void query.refetch()} />;
  }
  return <TaskView task={query.data} onDeleted={onDeleted} />;
}

// Title, description and names are user text: shown as text; line breaks of the description are kept.
function TaskView({ task, onDeleted }: { task: Task; onDeleted: TaskDetailsProps["onDeleted"] }) {
  return (
    <article aria-labelledby="task-title" className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        {task.parent !== null && (
          <p className="text-muted-foreground text-sm break-words">
            {"Subtask of "}
            <Link href={`/tasks/${task.parent.id}`} className="text-foreground underline underline-offset-2">{task.parent.title}</Link>
          </p>
        )}
        <h1 id="task-title" className="text-2xl font-semibold break-words">{task.title}</h1>
        <div className="flex gap-2">
          <TaskEditButton task={task} />
          <TaskDeleteButton task={task} onDeleted={() => onDeleted(task.parent?.id ?? null)} />
        </div>
      </header>
      <section aria-label="Description">
        {task.description === ""
          ? <p className="text-muted-foreground">No description.</p>
          : <p className="break-words whitespace-pre-wrap">{task.description}</p>}
      </section>
      <dl className="grid grid-cols-[auto_1fr] items-center gap-x-6 gap-y-2 text-sm">
        <dt className="text-muted-foreground">Status</dt>
        <dd><TaskStatusBadge status={task.status} /></dd>
        <dt className="text-muted-foreground">Priority</dt>
        <dd><TaskPriorityBadge priority={task.priority} /></dd>
        <dt className="text-muted-foreground">Assignee</dt>
        <dd className="break-words">{task.assignee === null ? "Unassigned" : task.assignee.name}</dd>
        <dt className="text-muted-foreground">Created</dt>
        <dd><TaskDate iso={task.createdAt} /></dd>
        <dt className="text-muted-foreground">Last updated</dt>
        <dd><TaskDate iso={task.updatedAt} withTime /></dd>
      </dl>
      {task.parent === null && <Subtasks parent={task} />}
    </article>
  );
}

function Subtasks({ parent }: { parent: Task }) {
  const query = useSubtasks(parent.id);
  return (
    <section aria-labelledby="task-subtasks" className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <h2 id="task-subtasks" className="text-lg font-semibold">{`Subtasks (${parent.subtaskCount})`}</h2>
        <TaskCreateButton label="Add subtask" variant="outline" parent={{ id: parent.id, title: parent.title }} />
      </div>
      {query.isPending && <div role="status" aria-label="Loading subtasks"><Skeleton className="h-16 w-full" /></div>}
      {query.isError && (
        <RetryAlert
          message={toBffFailure(query.error).message}
          isRetrying={query.isFetching}
          onRetry={() => void query.refetch()}
        />
      )}
      {query.isSuccess && query.data.data.length === 0 && <p className="text-muted-foreground">No subtasks yet.</p>}
      {query.isSuccess && query.data.data.length > 0 && (
        <>
          <ul className="divide-border divide-y rounded-lg border">
            {query.data.data.map((subtask) => <TaskRow key={subtask.id} task={subtask} />)}
          </ul>
          <p className="text-muted-foreground text-sm empty:hidden">
            {TaskSubtasksQuery.truncationNote(query.data.data.length, parent.subtaskCount)}
          </p>
        </>
      )}
    </section>
  );
}

function TaskDetailsSkeleton() {
  return (
    <div role="status" aria-label="Loading task" className="flex flex-col gap-3">
      <Skeleton className="h-8 w-2/3" />
      <Skeleton className="h-24 w-full" />
      <Skeleton className="h-24 w-full" />
    </div>
  );
}
