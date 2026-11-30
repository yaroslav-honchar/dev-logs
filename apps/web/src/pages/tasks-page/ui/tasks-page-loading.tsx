import { Skeleton } from "../../../shared/ui/skeleton";

const SKELETON_ROWS = 5;

// Shown while the server waits for the API on the way to the task list, so a slow API never looks like a dead click.
export function TasksPageLoading() {
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 p-6">
      <h1 className="text-xl font-semibold">Tasks</h1>
      <div role="status" aria-label="Loading tasks" className="flex flex-col gap-2">
        {Array.from({ length: SKELETON_ROWS }, (_, index) => <Skeleton key={index} className="h-16 w-full" />)}
      </div>
    </main>
  );
}
