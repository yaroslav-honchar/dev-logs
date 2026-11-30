"use client";

import { useState } from "react";

import { type MemberListOptions, MemberList, useMembers } from "../../../entities/member";
import { ChooseMemberButton, useChooseMember } from "../../../features/current-member";
import { MemberCreateForm } from "../../../features/member-create";
import { toBffFailure } from "../../../shared/bff";
import { Alert, AlertDescription } from "../../../shared/ui/alert";
import { RetryAlert } from "../../../shared/ui/retry-alert";
import { Separator } from "../../../shared/ui/separator";
import { Skeleton } from "../../../shared/ui/skeleton";

// Pick yourself from the team (when there is one) or add yourself; the list state is local, not in the address.
export const MemberChooser = () => {
  const team = useMembers();
  const { choose, isError, error } = useChooseMember();
  const [options, setOptions] = useState<MemberListOptions>({ page: 1 });

  if (team.isPending) return (
    <div role="status" aria-label="Loading members" className="flex flex-col gap-2">
      <Skeleton className="h-8 w-full" />
      <Skeleton className="h-8 w-full" />
      <Skeleton className="h-8 w-full" />
    </div>
  );

  if (team.isError) {
    return (
      <RetryAlert
        message={toBffFailure(team.error).message}
        isRetrying={team.isFetching}
        onRetry={() => void team.refetch()}
      />
    );
  }

  const hasMembers = team.data.meta.itemCount > 0;

  return (
    <div className="flex flex-col gap-4">
      {hasMembers && (
        <>
          <h2 className="type-heading">Pick yourself</h2>
          <MemberList
            options={options}
            onOptionsChange={setOptions}
            renderAction={(member) => <ChooseMemberButton member={member} />}
          />
          <Separator />
        </>
      )}
      <h2 className="type-heading">{hasMembers ? "Not on the list? Add yourself" : "Add yourself"}</h2>
      <MemberCreateForm
        label="Your name"
        onCreated={choose}
        renderPick={(member) => <ChooseMemberButton member={member} />}
      />
      {isError && (
        <Alert variant="destructive"><AlertDescription>{toBffFailure(error).message}</AlertDescription></Alert>
      )}
    </div>
  );
};
