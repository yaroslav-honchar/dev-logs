"use client";

import { useState } from "react";

import { TaskListMatch, TaskListOptionsCodec } from "../../../entities/task";
import { useCurrentMember } from "../../../features/current-member";
import { useTaskCreatedStore } from "../../../features/task-create";
import { TasksFilter, TasksFilterChips } from "../../../features/tasks-filter";
import { PageContent, PageHeader } from "../../../shared/ui/page-header";
import { TaskList } from "../../../widgets/task-list";
import { TaskModal } from "../../../widgets/task-modal";
import { TasksPageTitle } from "../lib/tasks-page-title";
import { useTaskListOptions } from "../model/use-task-list-options";
import { TasksPageHiddenNotice } from "./tasks-page-notice";

export const TasksPageContent = () => {
  const [options, setOptions, isNavigating] = useTaskListOptions();
  const viewer = useCurrentMember();
  const created = useTaskCreatedStore((state) => state.created);

  const address = TaskListOptionsCodec.write(options).toString();

  // The notice belongs to the list a task was created on: a creation made before this page opened, or another filter
  // or page, shows none. A new creation is noticed while rendering (React's way to adjust state to a changed value).
  const [seen, setSeen] = useState({ sequence: created?.sequence ?? 0, address });

  if (created !== undefined && created.sequence !== seen.sequence) setSeen({ sequence: created.sequence, address });

  const hidden = created !== undefined && created.sequence === seen.sequence && seen.address === address
    && !TaskListMatch.includes(created.task, options, viewer.id);

  return (
    <PageContent>
      <PageHeader
        title={TasksPageTitle.of(options)}
        actions={<TasksFilter options={options} onOptionsChange={setOptions} />}
      >
        <TasksFilterChips options={options} onOptionsChange={setOptions} />
      </PageHeader>
      <div role="status" className="empty:hidden">
        {hidden && <TasksPageHiddenNotice task={created.task} />}
      </div>
      <TaskList options={options} onOptionsChange={setOptions} isNavigating={isNavigating} />
      <TaskModal />
    </PageContent>
  );
};
