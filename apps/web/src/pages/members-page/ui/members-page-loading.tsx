import { Skeleton } from "../../../shared/ui/skeleton";

export function MembersPageLoading() {
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 p-6">
      <h1 className="text-xl font-semibold">Team members</h1>
      <Skeleton role="status" aria-label="Loading members" className="h-24 w-full" />
    </main>
  );
}
