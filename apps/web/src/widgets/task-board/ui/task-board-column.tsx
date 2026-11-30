"use client";

import type { TaskPage } from "@packages/contract";

import { PlusIcon } from "lucide-react";
import { useId } from "react";

import { TASK_STATUS_LABELS, TaskColumn, TaskColumnHead, type TaskColumnQuery, type TaskStatus } from "../../../entities/task";
import { TaskCreateButton } from "../../../features/task-create";
import { TaskEditableCard } from "../../../features/task-edit";
import { toBffFailure } from "../../../shared/bff";
import { Button } from "../../../shared/ui/button";
import { RetryAlert } from "../../../shared/ui/retry-alert";
import { TASK_BOARD_COLUMN_CLASS } from "../config/task-board.constants";
import { TaskBoardCardsSkeleton } from "./task-board-skeleton";

type TaskBoardColumnProps = {
  status: TaskStatus;
  query: TaskColumnQuery;
};

// One column of the board. Its failure stays in the column (the others are still usable) and its retry asks for this
// column only.
export const TaskBoardColumn = ({ status, query }: TaskBoardColumnProps) => {
  const headingId = useId();

  const pages = query.data?.pages;

  return (
    <section aria-labelledby={headingId} aria-busy={query.isPlaceholderData} className={TASK_BOARD_COLUMN_CLASS}>
      <TaskColumnHead
        status={status}
        count={pages === undefined ? undefined : TaskColumn.count(pages)}
        headingId={headingId}
      />
      {pages === undefined
        ? <TaskBoardColumnPending status={status} query={query} />
        : <TaskBoardColumnTasks status={status} pages={pages} query={query} headingId={headingId} />}
    </section>
  );
};

const TaskBoardColumnPending = ({ status, query }: TaskBoardColumnProps) => {
  if (!query.isError) return <TaskBoardCardsSkeleton />;

  const failure = toBffFailure(query.error);

  return (
    <RetryAlert
      title={failure.code === "TOO_MANY_REQUESTS" ? "Too many requests" : `Could not load ${TASK_STATUS_LABELS[status]}`}
      message={failure.message}
      isRetrying={query.isFetching}
      onRetry={() => void query.refetch()}
    />
  );
};

type TaskBoardColumnTasksProps = TaskBoardColumnProps & {
  pages: readonly TaskPage[];
  headingId: string;
};

const TaskBoardColumnTasks = ({ status, pages, query, headingId }: TaskBoardColumnTasksProps) => {
  const tasks = TaskColumn.tasks(pages);
  const remaining = TaskColumn.remaining(pages);
  const moreLabel = TaskColumn.moreLabel(remaining, TASK_STATUS_LABELS[status], query);

  return (
    <>
      {tasks.length === 0
        ? <p className="text-muted-foreground type-body px-2 py-3 text-center">No tasks</p>
        : <ul className="flex flex-col gap-2">{tasks.map((task) => <TaskEditableCard key={task.id} task={task} headingId={headingId} />)}</ul>}
      {remaining > 0 && (
        <Button
          type="button"
          variant="ghost"
          disabled={query.isFetchingNextPage}
          className="text-muted-foreground h-8 w-full font-normal"
          onClick={() => void query.fetchNextPage()}
        >
          {moreLabel}
        </Button>
      )}
      <TaskCreateButton
        label="Add task"
        status={status}
        variant="ghost"
        icon={<PlusIcon aria-hidden="true" className="text-mac-red-ink" />}
        className="text-muted-foreground h-8 w-full justify-start gap-2 px-2 font-normal"
      />
    </>
  );
};
