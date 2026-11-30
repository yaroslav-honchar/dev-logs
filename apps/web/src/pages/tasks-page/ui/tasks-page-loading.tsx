"use client";

import { useSearchParams } from "next/navigation";

import { TASK_VIEW_DEFAULT, TaskListSkeleton, TaskViews } from "../../../entities/task";
import { PageContent, PageHeader } from "../../../shared/ui/page-header";
import { TaskBoardSkeleton } from "../../../widgets/task-board";

// Shown while the server waits for the API on the way to the tasks, so a slow API never looks like a dead click.
export const TasksPageLoading = () => {
  const params = useSearchParams();

  const view = TaskViews.read(new URLSearchParams(params?.toString()));

  return (
    <PageContent>
      <PageHeader title="Tasks" />
      {view === TASK_VIEW_DEFAULT ? <TaskBoardSkeleton /> : <TaskListSkeleton />}
    </PageContent>
  );
};
