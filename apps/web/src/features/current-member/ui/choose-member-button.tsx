"use client";

import type { Member } from "@packages/contract";

import { toBffFailure } from "../../../shared/bff";
import { Button } from "../../../shared/ui/button";
import { useChooseMember } from "../api/choose-member.mutation";

type ChooseMemberButtonProps = {
  member: Member;
};

export const ChooseMemberButton = ({ member }: ChooseMemberButtonProps) => {
  const { choose, isPending, isError, error } = useChooseMember();

  return (
    <span className="flex items-center gap-2">
      {isError && <span role="alert" className="text-destructive type-body">{toBffFailure(error).message}</span>}
      <Button
        type="button"
        variant="secondary"
        size="sm"
        disabled={isPending}
        aria-label={`That is me, ${member.name}`}
        onClick={() => choose(member)}
      >
        That is me
      </Button>
    </span>
  );
};
