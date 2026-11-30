import { PageContent, PageHeader } from "../../../shared/ui/page-header";
import { Skeleton } from "../../../shared/ui/skeleton";

export const MembersPageLoading = () => {
  return (
    <PageContent>
      <PageHeader title="Team members" />
      <div role="status" aria-label="Loading members" className="flex flex-col">
        {Array.from({ length: 5 }, (_, index) => (
          <div key={index} className="flex items-center gap-3 px-2 py-2.5">
            <Skeleton className="size-6 rounded-full" />
            <Skeleton className="h-4 w-2/5" />
          </div>
        ))}
      </div>
    </PageContent>
  );
};
