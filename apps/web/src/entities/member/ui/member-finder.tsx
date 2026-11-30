"use client";

import type { Member } from "@packages/contract";
import type { ReactNode } from "react";

import { Fragment, useEffect, useId, useState } from "react";

import { toBffFailure } from "../../../shared/bff";
import { Button } from "../../../shared/ui/button";
import { Input } from "../../../shared/ui/input";
import { Label } from "../../../shared/ui/label";
import { useMembers } from "../api";
import { MEMBER_FINDER_SEARCH_DELAY_MS } from "../config/member.constants";
import { MemberSearchDraft } from "../lib";

type MemberFinderProps = {
  renderChoice: (member: Member) => ReactNode;
};

// A member is found by typing a part of the name; the lookup waits for a pause in typing. The caller draws each choice.
export const MemberFinder = ({ renderChoice }: MemberFinderProps) => {
  const fieldId = useId();
  const [term, setTerm] = useState("");
  const [search, setSearch] = useState<string>();

  const query = useMembers({ search });

  useEffect(() => {
    const timer = setTimeout(() => setSearch(MemberSearchDraft.toSearch(term)), MEMBER_FINDER_SEARCH_DELAY_MS);

    return () => clearTimeout(timer);
  }, [term]);

  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={fieldId}>Find a member</Label>
      <Input id={fieldId} type="search" value={term} placeholder="Part of a name" onChange={(event) => setTerm(event.target.value)} />
      <div aria-live="polite" className="flex max-h-56 flex-col gap-1 overflow-y-auto">
        {query.isPending && <p className="text-muted-foreground px-2 type-callout">Loading members…</p>}
        {query.isError && (
          <p className="text-destructive px-2 type-body">
            {toBffFailure(query.error).message}
            {" "}
            <Button type="button" variant="link" size="sm" onClick={() => void query.refetch()}>Retry</Button>
          </p>
        )}
        {query.isSuccess && query.data.data.length === 0 && <p className="text-muted-foreground px-2 type-callout">No member matches.</p>}
        {query.isSuccess && query.data.data.map((member) => (
          <Fragment key={member.id}>{renderChoice(member)}</Fragment>
        ))}
        {query.isSuccess && query.data.meta.hasNextPage && (
          <p className="text-muted-foreground px-2 type-callout">More members match. Type more of the name.</p>
        )}
      </div>
    </div>
  );
};
