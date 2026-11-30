import { TaskListSkeleton } from "../../../entities/task";
import { PageContent, PageHeader } from "../../../shared/ui/page-header";

// Shown while the server waits for the API on the way to the task list, so a slow API never looks like a dead click.
export const TasksPageLoading = () => {
  return (
    <PageContent>
      <PageHeader title="Tasks" />
      <TaskListSkeleton />
    </PageContent>
  );
};
