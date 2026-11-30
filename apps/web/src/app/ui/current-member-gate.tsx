"use client";

import type { ReactNode } from "react";

import { useMember } from "../../entities/member";
import { CurrentMemberProvider } from "../../features/current-member";
import { toBffFailure } from "../../shared/bff";
import { RetryAlert } from "../../shared/ui/retry-alert";
import { Skeleton } from "../../shared/ui/skeleton";
import { WhoAreYou } from "../../widgets/member-identity";

type CurrentMemberGateProps = {
  memberId: string | undefined;
  children: ReactNode;
};

// Nothing of the app shows before the user is a known member; a remembered member the API does not know is asked again.
export const CurrentMemberGate = ({ memberId, children }: CurrentMemberGateProps) => {
  if (memberId === undefined) return <WhoAreYou />;
  return <RememberedMemberGate memberId={memberId}>{children}</RememberedMemberGate>;
};

const RememberedMemberGate = ({ memberId, children }: { memberId: string; children: ReactNode }) => {
  const query = useMember(memberId);

  if (query.isPending) return <Skeleton role="status" aria-label="Loading" className="mx-auto mt-6 h-10 w-full max-w-3xl" />;

  if (query.isError) {
    const failure = toBffFailure(query.error);

    if (failure.code === "NOT_FOUND") return <WhoAreYou />;
    return (
      <main className="mx-auto max-w-xl p-6">
        <RetryAlert message={failure.message} isRetrying={query.isFetching} onRetry={() => void query.refetch()} />
      </main>
    );
  }

  return <CurrentMemberProvider member={query.data}>{children}</CurrentMemberProvider>;
};
