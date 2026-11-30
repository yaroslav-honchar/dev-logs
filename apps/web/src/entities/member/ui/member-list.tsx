"use client";

import type { Member } from "@packages/contract";
import type { ReactNode } from "react";

import { PAGINATION_MAX_SEARCH_LENGTH } from "@packages/contract";
import { useState } from "react";

import { toBffFailure } from "../../../shared/bff";
import { Button } from "../../../shared/ui/button";
import { Input } from "../../../shared/ui/input";
import { Label } from "../../../shared/ui/label";
import { RetryAlert } from "../../../shared/ui/retry-alert";
import { Skeleton } from "../../../shared/ui/skeleton";
import { useMembers } from "../api";
import { type MemberListOptions } from "../lib";
import { MemberName } from "./member-name";

interface MemberListProps {
  options: MemberListOptions;
  onOptionsChange: (options: MemberListOptions) => void;
  renderAction?: (member: Member) => ReactNode;
}

const SKELETON_ROWS = 4;

export function MemberList({ options, onOptionsChange, renderAction }: MemberListProps) {
  return (
    <section aria-label="Team members" className="flex flex-col gap-4">
      <MemberSearch key={options.search ?? ""} search={options.search} onSearch={(search) => onOptionsChange({ page: 1, search })} />
      <MemberListBody options={options} onOptionsChange={onOptionsChange} renderAction={renderAction} />
    </section>
  );
}

function MemberSearch({ search, onSearch }: { search?: string; onSearch: (search: string | undefined) => void }) {
  const [draft, setDraft] = useState(search ?? "");
  return (
    <form
      role="search"
      className="flex items-end gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        onSearch(draft.trim() || undefined);
      }}
    >
      <div className="flex flex-1 flex-col gap-1.5">
        <Label htmlFor="member-search">Search members</Label>
        <Input
          id="member-search"
          type="search"
          value={draft}
          maxLength={PAGINATION_MAX_SEARCH_LENGTH}
          placeholder="Part of a name"
          onChange={(event) => setDraft(event.target.value)}
        />
      </div>
      <Button type="submit" variant="secondary">Search</Button>
      {search !== undefined && <Button type="button" variant="ghost" onClick={() => onSearch(undefined)}>Clear</Button>}
    </form>
  );
}

function MemberListBody({ options, onOptionsChange, renderAction }: MemberListProps) {
  const query = useMembers({ page: options.page, search: options.search });
  if (query.isPending) return <MemberListSkeleton />;
  if (query.isError) {
    return (
      <RetryAlert
        message={toBffFailure(query.error).message}
        isRetrying={query.isFetching}
        onRetry={() => void query.refetch()}
      />
    );
  }
  const { data: members, meta } = query.data;
  if (members.length === 0) return <MemberListEmpty options={options} onOptionsChange={onOptionsChange} />;
  return (
    <>
      <ul className="divide-border divide-y rounded-lg border">
        {members.map((member) => (
          <li key={member.id} className="flex items-center justify-between gap-3 px-4 py-2">
            <MemberName member={member} />
            {renderAction?.(member)}
          </li>
        ))}
      </ul>
      <nav aria-label="Member pages" className="flex items-center justify-between gap-2">
        <Button
          type="button"
          variant="outline"
          disabled={!meta.hasPreviousPage}
          onClick={() => onOptionsChange({ ...options, page: meta.page - 1 })}
        >
          Previous
        </Button>
        <span aria-live="polite" className="text-muted-foreground text-sm">
          {`Page ${meta.page} of ${meta.pageCount}`}
        </span>
        <Button
          type="button"
          variant="outline"
          disabled={!meta.hasNextPage}
          onClick={() => onOptionsChange({ ...options, page: meta.page + 1 })}
        >
          Next
        </Button>
      </nav>
    </>
  );
}

function MemberListEmpty({ options, onOptionsChange }: Pick<MemberListProps, "options" | "onOptionsChange">) {
  if (options.search !== undefined) return <p className="text-muted-foreground">No member matches this search.</p>;
  if (options.page > 1) {
    return (
      <div className="flex items-center gap-3">
        <p className="text-muted-foreground">There are no members on this page.</p>
        <Button type="button" variant="outline" onClick={() => onOptionsChange({ page: 1 })}>First page</Button>
      </div>
    );
  }
  return <p className="text-muted-foreground">There are no members yet.</p>;
}

function MemberListSkeleton() {
  return (
    <div role="status" aria-label="Loading members" className="flex flex-col gap-2">
      {Array.from({ length: SKELETON_ROWS }, (_, index) => <Skeleton key={index} className="h-10 w-full" />)}
    </div>
  );
}
