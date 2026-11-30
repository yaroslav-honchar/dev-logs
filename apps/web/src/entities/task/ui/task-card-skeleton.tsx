import { Skeleton } from "../../../shared/ui/skeleton";

// A card's shape (a circle with a title line, a description line, a short meta line) while a column loads.
export const TaskCardSkeleton = () => {
  return (
    <li className="flex flex-col gap-2 rounded-[10px] border p-3">
      <div className="flex items-start gap-2">
        <Skeleton className="size-[18px] shrink-0 rounded-full" />
        <Skeleton className="h-4 w-3/5" />
      </div>
      <Skeleton className="h-3 w-4/5" />
      <Skeleton className="h-3 w-2/5" />
    </li>
  );
};
