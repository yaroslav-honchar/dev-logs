import { Skeleton } from "../../../shared/ui/skeleton";

// Shown while the server waits for the API on the way to a task.
export function TaskPageLoading() {
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 p-6">
      <div role="status" aria-label="Loading task" className="flex flex-col gap-3">
        <Skeleton className="h-8 w-2/3" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
    </main>
  );
}
