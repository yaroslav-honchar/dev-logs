import { Skeleton } from "../../shared/ui/skeleton";

// Shown while the server waits for the API to say who the user is.
export const CurrentMemberFallback = () => {
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-3 p-6">
      <div role="status" aria-label="Loading" className="flex flex-col">
        <Skeleton className="mb-4 h-8 w-1/3" />
        {Array.from({ length: 5 }, (_, index) => (
          <div key={index} className="flex items-start gap-3 px-2 py-3">
            <Skeleton className="size-[18px] rounded-full" />
            <div className="flex flex-1 flex-col gap-2">
              <Skeleton className="h-4 w-2/5" />
              <Skeleton className="h-3 w-3/5" />
            </div>
          </div>
        ))}
      </div>
    </main>
  );
};
