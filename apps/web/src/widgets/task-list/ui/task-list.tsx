"use client";

import { ChevronLeftIcon, ChevronRightIcon, ListTodoIcon, PlusIcon, SearchXIcon } from "lucide-react";

import { TASK_LIST_DEFAULT_OPTIONS, TASK_PERIOD_ALL, TaskListSkeleton, TaskRow, type TaskListOptions, useTasks } from "../../../entities/task";
import { useCurrentMember } from "../../../features/current-member";
import { TaskCreateButton } from "../../../features/task-create";
import { TasksFilterRules } from "../../../features/tasks-filter";
import { toBffFailure } from "../../../shared/bff";
import { cn } from "../../../shared/lib";
import { Button } from "../../../shared/ui/button";
import { EmptyState } from "../../../shared/ui/empty-state";
import { RetryAlert } from "../../../shared/ui/retry-alert";

type TaskListProps = {
  options: TaskListOptions;
  onOptionsChange: (options: TaskListOptions) => void;
};

type TaskListWidgetProps = {
  isNavigating: boolean;
} & TaskListProps;

export const TaskList = ({ options, onOptionsChange, isNavigating }: TaskListWidgetProps) => {
  return (
    <section aria-label="Tasks" className="flex flex-1 flex-col">
      <TaskListBody options={options} onOptionsChange={onOptionsChange} isNavigating={isNavigating} />
    </section>
  );
};

const TaskListBody = ({ options, onOptionsChange, isNavigating }: TaskListWidgetProps) => {
  const viewer = useCurrentMember();
  const query = useTasks(options, viewer.id);

  if (query.isPending) return <TaskListSkeleton />;

  if (query.isError) {
    const failure = toBffFailure(query.error);

    return (
      <RetryAlert
        title={failure.code === "TOO_MANY_REQUESTS" ? "Too many requests" : undefined}
        message={failure.message}
        isRetrying={query.isFetching}
        onRetry={() => void query.refetch()}
      />
    );
  }

  const { data: tasks, meta } = query.data;

  if (tasks.length === 0) return <TaskListEmpty options={options} onOptionsChange={onOptionsChange} />;

  const isBusy = query.isPlaceholderData || isNavigating;

  return (
    <div aria-busy={isBusy} className="flex flex-1 flex-col gap-3">
      <ul className={cn("transition-opacity", isBusy && "opacity-50")}>
        {tasks.map((task) => <TaskRow key={task.id} task={task} />)}
        <li>
          <TaskCreateButton
            label="Add task"
            variant="ghost"
            icon={<PlusIcon aria-hidden="true" className="text-mac-red-ink" />}
            className="text-muted-foreground h-10 w-full justify-start gap-3 rounded-lg px-2 font-normal"
          />
        </li>
      </ul>
      <nav aria-label="Task pages" className="mt-auto flex items-center justify-center gap-1">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Previous page"
          disabled={!meta.hasPreviousPage}
          onClick={() => onOptionsChange({ ...options, page: meta.page - 1 })}
        >
          <ChevronLeftIcon aria-hidden="true" />
        </Button>
        <span aria-live="polite" className="text-muted-foreground type-callout px-2">
          {`Page ${meta.page} of ${meta.pageCount}`}
        </span>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Next page"
          disabled={!meta.hasNextPage}
          onClick={() => onOptionsChange({ ...options, page: meta.page + 1 })}
        >
          <ChevronRightIcon aria-hidden="true" />
        </Button>
      </nav>
    </div>
  );
};

const TaskListEmpty = ({ options, onOptionsChange }: TaskListProps) => {
  const kind = TasksFilterRules.emptyKind(options);

  if (kind === "page") {
    return (
      <EmptyState icon={<ListTodoIcon />} title="No tasks on this page">
        <Button type="button" variant="secondary" onClick={() => onOptionsChange({ ...options, page: TASK_LIST_DEFAULT_OPTIONS.page })}>
          First page
        </Button>
      </EmptyState>
    );
  }

  if (kind === "filters") {
    return (
      <EmptyState icon={<SearchXIcon />} title="No task matches these options" description="Try other options or start over.">
        <Button type="button" variant="secondary" onClick={() => onOptionsChange(TasksFilterRules.clear(options))}>
          Clear the options
        </Button>
      </EmptyState>
    );
  }

  if (kind === "period") {
    return (
      <EmptyState icon={<ListTodoIcon />} title="No tasks were created in this period" description="Older tasks may exist.">
        <Button type="button" variant="secondary" onClick={() => onOptionsChange({ ...options, period: TASK_PERIOD_ALL })}>
          Show all
        </Button>
      </EmptyState>
    );
  }

  return (
    <EmptyState icon={<ListTodoIcon />} title="There are no tasks yet" description="Create the first one to get started.">
      <TaskCreateButton label="Create a task" variant="secondary" />
    </EmptyState>
  );
};
