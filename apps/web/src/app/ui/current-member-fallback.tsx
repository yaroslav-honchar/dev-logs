import { Skeleton } from "../../shared/ui/skeleton";

// Shown while the server waits for the API to say who the user is.
export function CurrentMemberFallback() {
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-3 p-6">
      <div role="status" aria-label="Loading" className="flex flex-col gap-3">
        <Skeleton className="h-8 w-1/3" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
    </main>
  );
}
