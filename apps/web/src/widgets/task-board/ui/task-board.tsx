"use client";

import {
  TASK_PERIOD_ALL,
  TaskBoardQuery,
  TaskColumn,
  TaskEmptyState,
  type TaskListOptions,
} from "../../../entities/task";
import { useCurrentMember } from "../../../features/current-member";
import { TaskCreateButton } from "../../../features/task-create";
import { TasksFilterRules } from "../../../features/tasks-filter";
import { cn } from "../../../shared/lib";
import { TASK_BOARD_SCROLLER_CLASS } from "../config/task-board.constants";
import { useTaskBoard } from "../model";
import { TaskBoardColumn } from "./task-board-column";

type TaskBoardProps = {
  options: TaskListOptions;
  onOptionsChange: (options: TaskListOptions) => void;
  isNavigating: boolean;
};

// The tasks by status: three columns that use the list's options except the status and the page. A column loads,
// fails and pages on its own; the whole board is "empty" only once all three answered with no task.
export const TaskBoard = ({ options, onOptionsChange, isNavigating }: TaskBoardProps) => {
  const viewer = useCurrentMember();
  const columns = useTaskBoard(options, viewer.id);

  const isEmpty = columns.every(({ query }) => (
    query.data !== undefined && !query.isPlaceholderData && TaskColumn.count(query.data.pages) === 0
  ));
  const isBusy = isNavigating || columns.some(({ query }) => query.isPlaceholderData);

  return (
    <section aria-label="Tasks" className="flex flex-1 flex-col">
      {isEmpty
        ? <TaskBoardEmpty options={options} onOptionsChange={onOptionsChange} />
        : (
            <div aria-busy={isBusy} className={cn(TASK_BOARD_SCROLLER_CLASS, "transition-opacity", isBusy && "opacity-50")}>
              {columns.map(({ status, query }) => <TaskBoardColumn key={status} status={status} query={query} />)}
            </div>
          )}
    </section>
  );
};

type TaskBoardEmptyProps = Pick<TaskBoardProps, "options" | "onOptionsChange">;

const TaskBoardEmpty = ({ options, onOptionsChange }: TaskBoardEmptyProps) => {
  return (
    <TaskEmptyState
      kind={TasksFilterRules.resultEmptyKind(TaskBoardQuery.options(options))}
      onClearOptions={() => onOptionsChange(TasksFilterRules.clear(options))}
      onShowAll={() => onOptionsChange({ ...options, period: TASK_PERIOD_ALL })}
      create={<TaskCreateButton label="Create a task" variant="secondary" />}
    />
  );
};
