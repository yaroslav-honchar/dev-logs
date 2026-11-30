"use client";

import { useState } from "react";

import { TASK_VIEW_DEFAULT, TaskBoardQuery, TaskListMatch, TaskListOptionsCodec, TaskViews } from "../../../entities/task";
import { useCurrentMember } from "../../../features/current-member";
import { useTaskCreatedStore } from "../../../features/task-create";
import { TasksFilter, TasksFilterChips } from "../../../features/tasks-filter";
import { TasksViewSwitch } from "../../../features/tasks-view";
import { PageContent, PageHeader } from "../../../shared/ui/page-header";
import { TaskBoard } from "../../../widgets/task-board";
import { TaskList } from "../../../widgets/task-list";
import { TaskModal } from "../../../widgets/task-modal";
import { TasksPageTitle } from "../lib/tasks-page-title";
import { useTaskListOptions } from "../model/use-task-list-options";
import { TasksPageHiddenNotice } from "./tasks-page-notice";

export const TasksPageContent = () => {
  const { options, view, setOptions, setView, isNavigating } = useTaskListOptions();
  const viewer = useCurrentMember();
  const created = useTaskCreatedStore((state) => state.created);

  const isBoard = view === TASK_VIEW_DEFAULT;
  const address = TaskViews.write(TaskListOptionsCodec.write(options), view).toString();

  // The notice belongs to the list a task was created on: a creation made before this page opened, or another filter
  // or page, shows none. A new creation is noticed while rendering (React's way to adjust state to a changed value).
  const [seen, setSeen] = useState({ sequence: created?.sequence ?? 0, address });

  if (created !== undefined && created.sequence !== seen.sequence) setSeen({ sequence: created.sequence, address });

  const hidden = created !== undefined && created.sequence === seen.sequence && seen.address === address
    && !TaskListMatch.includes(created.task, isBoard ? TaskBoardQuery.options(options) : options, viewer.id);

  return (
    <PageContent>
      <PageHeader
        title={TasksPageTitle.of(options)}
        actions={(
          <>
            <TasksViewSwitch view={view} onViewChange={setView} />
            <TasksFilter options={options} onOptionsChange={setOptions} canFilterByStatus={!isBoard} />
          </>
        )}
      >
        <TasksFilterChips options={options} onOptionsChange={setOptions} canFilterByStatus={!isBoard} />
      </PageHeader>
      <div role="status" className="empty:hidden">
        {hidden && <TasksPageHiddenNotice task={created.task} />}
      </div>
      {isBoard
        ? <TaskBoard options={options} onOptionsChange={setOptions} isNavigating={isNavigating} />
        : <TaskList options={options} onOptionsChange={setOptions} isNavigating={isNavigating} />}
      <TaskModal />
    </PageContent>
  );
};
