"use client";

import type { Task } from "@packages/contract";
import type { ReactNode } from "react";

import { PlusIcon } from "lucide-react";

import {
  TaskDate,
  TaskLink,
  TaskNotFound,
  TaskPriorityBadge,
  TaskRow,
  TaskStatusBadge,
  TaskSubtasksQuery,
  type TaskModalState,
  TaskEstimate,
  TaskFormat,
  TaskModalLevel,
  useSubtasks,
  useTask,
  useTaskLevelHintStore,
} from "../../../entities/task";
import { TaskCreateButton } from "../../../features/task-create";
import { toBffFailure } from "../../../shared/bff";
import { Avatar } from "../../../shared/ui/avatar";
import { DialogTitle } from "../../../shared/ui/dialog";
import { RetryAlert } from "../../../shared/ui/retry-alert";
import { Skeleton } from "../../../shared/ui/skeleton";
import { TaskModalProgress } from "../lib/task-modal-progress";
import { TaskModalActions } from "./task-modal-actions";
import { TaskModalBar } from "./task-modal-bar";

type TaskModalBodyProps = {
  state: Exclude<TaskModalState, { kind: "closed" }>;
  // The parent's id for a deleted subtask (its parent is shown instead), `null` for a top-level task (it closes).
  onDeleted: (parentId: string | null) => void;
  notFoundAction: ReactNode;
};

export const TaskModalBody = ({ state, onDeleted, notFoundAction }: TaskModalBodyProps) => {
  if (state.kind === "invalid") return <ModalNotFound action={notFoundAction} />;
  return <TaskModalTask id={state.id} onDeleted={onDeleted} notFoundAction={notFoundAction} />;
};

const ModalNotFound = ({ action }: { action: ReactNode }) => {
  return (
    <>
      <TaskModalBar />
      <DialogTitle className="sr-only">Task not found</DialogTitle>
      <TaskNotFound>{action}</TaskNotFound>
    </>
  );
};

type TaskModalTaskProps = {
  id: string;
} & Omit<TaskModalBodyProps, "state">;

const TaskModalTask = ({ id, onDeleted, notFoundAction }: TaskModalTaskProps) => {
  // Both reads start together, so the subtasks are not waiting for the task; a task the opener knows to be a subtask
  // has none, so its subtasks are not read.
  const hint = useTaskLevelHintStore((store) => store.hint);
  const query = useTask(id);
  const subtasks = useSubtasks(id, TaskModalLevel.wantsSubtasks(hint, id));

  if (query.isPending) return <ModalSkeleton />;

  if (query.isError) {
    const failure = toBffFailure(query.error);

    if (failure.code === "NOT_FOUND") return <ModalNotFound action={notFoundAction} />;
    return (
      <>
        <TaskModalBar />
        <DialogTitle className="sr-only">Task</DialogTitle>
        <div className="p-6">
          <RetryAlert message={failure.message} isRetrying={query.isFetching} onRetry={() => void query.refetch()} />
        </div>
      </>
    );
  }

  return <TaskView task={query.data} subtasks={subtasks} onDeleted={onDeleted} />;
};

// Title, description and names are user text: shown as text; line breaks of the description are kept.
type TaskViewProps = {
  task: Task;
  subtasks: SubtasksQuery;
  onDeleted: TaskModalBodyProps["onDeleted"];
};

const TaskView = ({ task, subtasks, onDeleted }: TaskViewProps) => {
  return (
    <>
      <TaskModalBar
        start={task.parent !== null && (
          <span className="wrap-anywhere">
            {"Subtask of "}
            <TaskLink id={task.parent.id} isSubtask={false} className="text-foreground underline underline-offset-2">{task.parent.title}</TaskLink>
          </span>
        )}
      >
        <TaskModalActions task={task} onDeleted={() => onDeleted(task.parent?.id ?? null)} />
      </TaskModalBar>
      <div className="flex min-w-0 flex-col gap-5 p-6 pt-3">
        <DialogTitle className="type-title-2 font-semibold wrap-anywhere">{task.title}</DialogTitle>
        <dl className="grid grid-cols-[7.5rem_1fr] items-center gap-x-4 gap-y-2.5 type-body">
          <dt className="text-muted-foreground">Status</dt>
          <dd><TaskStatusBadge status={task.status} /></dd>
          <dt className="text-muted-foreground">Priority</dt>
          <dd><TaskPriorityBadge priority={task.priority} /></dd>
          {task.estimateMinutes !== null && (
            <>
              <dt className="text-muted-foreground">Estimate</dt>
              <dd>{TaskEstimate.format(task.estimateMinutes)}</dd>
            </>
          )}
          <dt className="text-muted-foreground">Assignee</dt>
          <dd className="flex min-w-0 items-center gap-2 wrap-anywhere">
            {task.assignee === null
              ? "Unassigned"
              : (
                  <>
                    <Avatar name={task.assignee.name} seed={task.assignee.id} />
                    {task.assignee.name}
                  </>
                )}
          </dd>
          <dt className="text-muted-foreground">Created</dt>
          <dd><TaskDate iso={task.createdAt} /></dd>
          <dt className="text-muted-foreground">Last updated</dt>
          <dd><TaskDate iso={task.updatedAt} withTime /></dd>
        </dl>
        <section aria-label="Description">
          {task.description === ""
            ? <p className="text-muted-foreground type-body">No description.</p>
            : <p className="type-body wrap-anywhere whitespace-pre-wrap">{task.description}</p>}
        </section>
        {task.parent === null && <Subtasks parent={task} query={subtasks} />}
      </div>
    </>
  );
};

type SubtasksQuery = ReturnType<typeof useSubtasks>;

const Subtasks = ({ parent, query }: { parent: Task; query: SubtasksQuery }) => {
  const progress = TaskFormat.subtaskProgress(parent);

  return (
    <section aria-labelledby="task-subtasks" className="flex flex-col gap-2">
      <div className="flex items-baseline gap-2">
        <h3 id="task-subtasks" className="type-heading">Subtasks</h3>
        {progress !== undefined && (
          <span className="text-muted-foreground type-callout">
            <span aria-hidden="true">{progress.text}</span>
            <span className="sr-only">{progress.spoken}</span>
          </span>
        )}
      </div>
      {progress !== undefined && (
        <div
          role="progressbar"
          aria-label="Subtasks done"
          aria-valuemin={0}
          aria-valuemax={parent.subtaskCount}
          aria-valuenow={parent.subtaskDoneCount}
          aria-valuetext={progress.spoken}
          className="bg-secondary h-1 overflow-hidden rounded-full"
        >
          <div
            className="bg-mac-green h-full rounded-full transition-[width]"
            style={{ width: `${TaskModalProgress.percent(parent.subtaskDoneCount, parent.subtaskCount)}%` }}
          />
        </div>
      )}
      {query.isPending && <div role="status" aria-label="Loading subtasks"><Skeleton className="h-14 w-full" /></div>}
      {query.isError && (
        <RetryAlert
          message={toBffFailure(query.error).message}
          isRetrying={query.isFetching}
          onRetry={() => void query.refetch()}
        />
      )}
      {query.isSuccess && query.data.data.length > 0 && (
        <>
          <ul>
            {query.data.data.map((subtask) => <TaskRow key={subtask.id} task={subtask} showParent={false} />)}
          </ul>
          <p className="text-muted-foreground type-callout empty:hidden">
            {TaskSubtasksQuery.truncationNote(query.data.data.length, parent.subtaskCount)}
          </p>
        </>
      )}
      <TaskCreateButton
        label="Add subtask"
        variant="ghost"
        icon={<PlusIcon aria-hidden="true" />}
        className="text-muted-foreground -ml-2 w-fit justify-start font-normal"
        parent={{ id: parent.id, title: parent.title }}
      />
    </section>
  );
};

const ModalSkeleton = () => {
  return (
    <>
      <TaskModalBar />
      <div className="p-6 pt-3">
        <DialogTitle className="sr-only">Loading task</DialogTitle>
        <div role="status" aria-label="Loading task" className="flex flex-col gap-3">
          <Skeleton className="h-6 w-2/3" />
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-16 w-full" />
        </div>
      </div>
    </>
  );
};
