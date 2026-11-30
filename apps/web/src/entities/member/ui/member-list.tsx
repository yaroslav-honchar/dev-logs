"use client";

import type { Member } from "@packages/contract";
import type { ReactNode } from "react";

import { PAGINATION_MAX_SEARCH_LENGTH } from "@packages/contract";
import { ChevronLeftIcon, ChevronRightIcon, SearchIcon, SearchXIcon, UsersIcon } from "lucide-react";
import { useId, useState } from "react";

import { toBffFailure } from "../../../shared/bff";
import { cn } from "../../../shared/lib";
import { Avatar } from "../../../shared/ui/avatar";
import { Button } from "../../../shared/ui/button";
import { EmptyState } from "../../../shared/ui/empty-state";
import { Input } from "../../../shared/ui/input";
import { Label } from "../../../shared/ui/label";
import { RetryAlert } from "../../../shared/ui/retry-alert";
import { Skeleton } from "../../../shared/ui/skeleton";
import { useMembers } from "../api";
import { type MemberListOptions } from "../lib";
import { MemberName } from "./member-name";

type MemberListProps = {
  options: MemberListOptions;
  onOptionsChange: (options: MemberListOptions) => void;
  renderAction?: (member: Member) => ReactNode;
};

const SKELETON_ROWS = 5;

export const MemberList = ({ options, onOptionsChange, renderAction }: MemberListProps) => {
  return (
    <section aria-label="Team members" className="flex flex-col gap-4">
      <MemberListSearch options={options} onOptionsChange={onOptionsChange} className="sm:w-full" />
      <MemberListBody options={options} onOptionsChange={onOptionsChange} renderAction={renderAction} />
    </section>
  );
};

// The search and the rows are also used apart: the member page keeps the search in its header.
type MemberListSearchProps = Pick<MemberListProps, "options" | "onOptionsChange"> & { className?: string };

export const MemberListSearch = ({ options, onOptionsChange, className }: MemberListSearchProps) => {
  return (
    <MemberSearch
      key={options.search ?? ""}
      search={options.search}
      className={className}
      onSearch={(search) => onOptionsChange({ page: 1, search })}
    />
  );
};

type MemberSearchProps = {
  search?: string;
  onSearch: (search: string | undefined) => void;
  className?: string;
};

// No button: Enter searches; emptying the field shows everyone again at once.
const MemberSearch = ({ search, onSearch, className }: MemberSearchProps) => {
  const fieldId = useId();
  const [draft, setDraft] = useState(search ?? "");

  return (
    <form
      role="search"
      className={cn("relative w-full sm:w-[200px]", className)}
      onSubmit={(event) => {
        event.preventDefault();
        onSearch(draft.trim() || undefined);
      }}
    >
      <Label htmlFor={fieldId} className="sr-only">Search members</Label>
      <SearchIcon aria-hidden="true" className="text-muted-foreground pointer-events-none absolute top-1/2 left-2 size-4 -translate-y-1/2" />
      <Input
        id={fieldId}
        type="search"
        value={draft}
        maxLength={PAGINATION_MAX_SEARCH_LENGTH}
        placeholder="Search"
        className="h-8 pl-8"
        onChange={(event) => {
          setDraft(event.target.value);
          if (event.target.value === "" && search !== undefined) onSearch(undefined);
        }}
      />
    </form>
  );
};

export const MemberListBody = ({ options, onOptionsChange, renderAction }: MemberListProps) => {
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
    <div className="flex flex-1 flex-col gap-3">
      <ul>
        {members.map((member) => (
          <li
            key={member.id}
            className="after:bg-border relative flex items-center justify-between gap-3 rounded-lg px-2 py-2.5 after:absolute after:right-0 after:bottom-0 after:left-11 after:h-px hover:bg-accent"
          >
            <span className="type-body flex min-w-0 items-center gap-3">
              <Avatar name={member.name} seed={member.id} />
              <MemberName member={member} />
            </span>
            {renderAction?.(member)}
          </li>
        ))}
      </ul>
      <nav aria-label="Member pages" className="mt-auto flex items-center justify-center gap-1">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Previous page"
          disabled={!meta.hasPreviousPage}
          onClick={() => onOptionsChange({ ...options, page: meta.page - 1 })}
        >
          <ChevronLeftIcon aria-hidden="true" />
        </Button>
        <span aria-live="polite" className="text-muted-foreground type-callout px-2">
          {`Page ${meta.page} of ${meta.pageCount}`}
        </span>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Next page"
          disabled={!meta.hasNextPage}
          onClick={() => onOptionsChange({ ...options, page: meta.page + 1 })}
        >
          <ChevronRightIcon aria-hidden="true" />
        </Button>
      </nav>
    </div>
  );
};

const MemberListEmpty = ({ options, onOptionsChange }: Pick<MemberListProps, "options" | "onOptionsChange">) => {
  if (options.search !== undefined) {
    return (
      <EmptyState icon={<SearchXIcon />} title="No member matches this search" description="Try a part of another name.">
        <Button type="button" variant="secondary" onClick={() => onOptionsChange({ page: 1 })}>Clear the search</Button>
      </EmptyState>
    );
  }

  if (options.page > 1) {
    return (
      <EmptyState icon={<UsersIcon />} title="There are no members on this page">
        <Button type="button" variant="secondary" onClick={() => onOptionsChange({ page: 1 })}>First page</Button>
      </EmptyState>
    );
  }

  return <EmptyState icon={<UsersIcon />} title="There are no members yet" description="Add the first member to the team." />;
};

const MemberListSkeleton = () => {
  return (
    <div role="status" aria-label="Loading members" className="flex flex-col">
      {Array.from({ length: SKELETON_ROWS }, (_, index) => (
        <div key={index} className="flex items-center gap-3 px-2 py-2.5">
          <Skeleton className="size-6 rounded-full" />
          <Skeleton className="h-4 w-2/5" />
        </div>
      ))}
    </div>
  );
};
