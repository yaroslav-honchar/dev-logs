import { Skeleton } from "../../../shared/ui/skeleton";

const SKELETON_ROWS = 6;

// Rows of the shape of a task row (a circle and two lines), so the page does not jump when the list arrives.
export const TaskListSkeleton = () => {
  return (
    <div role="status" aria-label="Loading tasks" className="flex flex-col">
      {Array.from({ length: SKELETON_ROWS }, (_, index) => (
        <div key={index} className="flex items-start gap-3 px-2 py-3">
          <Skeleton className="size-[18px] rounded-full" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-4 w-2/5" />
            <Skeleton className="h-3 w-3/5" />
          </div>
        </div>
      ))}
    </div>
  );
};
