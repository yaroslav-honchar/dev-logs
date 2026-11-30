"use client";

import { TASK_LIST_DEFAULT_OPTIONS, TaskRow, type TaskListOptions, useTasks } from "../../../entities/task";
import { useCurrentMember } from "../../../features/current-member";
import { TasksFilter, TasksFilterRules } from "../../../features/tasks-filter";
import { toBffFailure } from "../../../shared/bff";
import { cn } from "../../../shared/lib";
import { Button } from "../../../shared/ui/button";
import { RetryAlert } from "../../../shared/ui/retry-alert";
import { Skeleton } from "../../../shared/ui/skeleton";

interface TaskListProps {
  options: TaskListOptions;
  onOptionsChange: (options: TaskListOptions) => void;
}

interface TaskListWidgetProps extends TaskListProps {
  isNavigating: boolean;
}

const SKELETON_ROWS = 5;

export function TaskList({ options, onOptionsChange, isNavigating }: TaskListWidgetProps) {
  return (
    <section aria-label="Tasks" className="flex flex-col gap-4">
      <TasksFilter options={options} onOptionsChange={onOptionsChange} />
      <TaskListBody options={options} onOptionsChange={onOptionsChange} isNavigating={isNavigating} />
    </section>
  );
}

function TaskListBody({ options, onOptionsChange, isNavigating }: TaskListWidgetProps) {
  const viewer = useCurrentMember();
  const query = useTasks(options, viewer.id);
  if (query.isPending) return <TaskListSkeleton />;
  if (query.isError) {
    return (
      <RetryAlert
        message={toBffFailure(query.error).message}
        isRetrying={query.isFetching}
        onRetry={() => void query.refetch()}
      />
    );
  }
  const { data: tasks, meta } = query.data;
  if (tasks.length === 0) return <TaskListEmpty options={options} onOptionsChange={onOptionsChange} />;
  const isBusy = query.isPlaceholderData || isNavigating;
  return (
    <div aria-busy={isBusy} className="flex flex-col gap-4">
      <ul className={cn("divide-border divide-y rounded-lg border transition-opacity", isBusy && "opacity-50")}>
        {tasks.map((task) => <TaskRow key={task.id} task={task} />)}
      </ul>
      <nav aria-label="Task pages" className="flex items-center justify-between gap-2">
        <Button
          type="button"
          variant="outline"
          disabled={!meta.hasPreviousPage}
          onClick={() => onOptionsChange({ ...options, page: meta.page - 1 })}
        >
          Previous
        </Button>
        <span aria-live="polite" className="text-muted-foreground text-sm">
          {`Page ${meta.page} of ${meta.pageCount}`}
        </span>
        <Button
          type="button"
          variant="outline"
          disabled={!meta.hasNextPage}
          onClick={() => onOptionsChange({ ...options, page: meta.page + 1 })}
        >
          Next
        </Button>
      </nav>
    </div>
  );
}

function TaskListEmpty({ options, onOptionsChange }: TaskListProps) {
  if (options.page > TASK_LIST_DEFAULT_OPTIONS.page) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <p className="text-muted-foreground">There are no tasks on this page.</p>
        <Button type="button" variant="outline" onClick={() => onOptionsChange({ ...options, page: TASK_LIST_DEFAULT_OPTIONS.page })}>
          First page
        </Button>
      </div>
    );
  }
  if (TasksFilterRules.hasFilters(options)) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <p className="text-muted-foreground">No task matches these filters.</p>
        <Button type="button" variant="outline" onClick={() => onOptionsChange(TasksFilterRules.clear(options))}>
          Clear filters
        </Button>
      </div>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-3">
      <p className="text-muted-foreground">There are no tasks yet.</p>
      <Button type="button" disabled aria-describedby="task-create-note">Create a task</Button>
      <p id="task-create-note" className="text-muted-foreground text-sm">Creating tasks arrives in the next step.</p>
    </div>
  );
}

function TaskListSkeleton() {
  return (
    <div role="status" aria-label="Loading tasks" className="flex flex-col gap-2">
      {Array.from({ length: SKELETON_ROWS }, (_, index) => <Skeleton key={index} className="h-16 w-full" />)}
    </div>
  );
}
