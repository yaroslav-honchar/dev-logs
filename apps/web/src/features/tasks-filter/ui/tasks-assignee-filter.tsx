"use client";

import { TASK_UNASSIGNED_FILTER } from "@packages/contract";
import { CheckIcon, ChevronDownIcon } from "lucide-react";
import { type ReactNode, useEffect, useId, useState } from "react";

import { MemberName, useMember, useMembers } from "../../../entities/member";
import { TASK_ASSIGNEE_MINE, type TaskAssigneeFilter } from "../../../entities/task";
import { toBffFailure } from "../../../shared/bff";
import { cn } from "../../../shared/lib";
import { Button } from "../../../shared/ui/button";
import { Input } from "../../../shared/ui/input";
import { Label } from "../../../shared/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "../../../shared/ui/popover";
import { TASKS_FILTER_ASSIGNEE_LABELS, TASKS_FILTER_MEMBER_SEARCH_DELAY_MS } from "../config/tasks-filter.constants";
import { TasksFilterRules } from "../model";

interface TasksAssigneeFilterProps {
  assignee?: TaskAssigneeFilter;
  onAssigneeChange: (assignee: TaskAssigneeFilter | undefined) => void;
}

export function TasksAssigneeFilter({ assignee, onAssigneeChange }: TasksAssigneeFilterProps) {
  const labelId = useId();
  const [isOpen, setIsOpen] = useState(false);

  function choose(next: TaskAssigneeFilter | undefined) {
    onAssigneeChange(next);
    setIsOpen(false);
  }

  return (
    <div className="flex flex-col gap-1.5">
      <span id={labelId} className="text-sm leading-none font-medium">Assignee</span>
      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger asChild>
          <Button type="button" variant="outline" aria-labelledby={`${labelId} ${labelId}-value`} className="justify-between">
            <span id={`${labelId}-value`}><AssigneeName assignee={assignee} /></span>
            <ChevronDownIcon aria-hidden="true" />
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" className="flex w-80 flex-col gap-3">
          <div className="flex flex-col gap-1">
            <AssigneeChoice isChosen={assignee === undefined} onChoose={() => choose(undefined)}>
              {TASKS_FILTER_ASSIGNEE_LABELS.everyone}
            </AssigneeChoice>
            <AssigneeChoice isChosen={assignee === TASK_ASSIGNEE_MINE} onChoose={() => choose(TASK_ASSIGNEE_MINE)}>
              {TASKS_FILTER_ASSIGNEE_LABELS.mine}
            </AssigneeChoice>
            <AssigneeChoice
              isChosen={assignee === TASK_UNASSIGNED_FILTER}
              onChoose={() => choose(TASK_UNASSIGNED_FILTER)}
            >
              {TASKS_FILTER_ASSIGNEE_LABELS.unassigned}
            </AssigneeChoice>
          </div>
          <MemberPicker assignee={assignee} onPick={choose} />
        </PopoverContent>
      </Popover>
    </div>
  );
}

interface AssigneeChoiceProps {
  isChosen: boolean;
  onChoose: () => void;
  isWrapping?: boolean;
  children: ReactNode;
}

// The chosen item is told by a check mark and `aria-pressed`, not by colour alone.
function AssigneeChoice({ isChosen, onChoose, isWrapping = false, children }: AssigneeChoiceProps) {
  return (
    <Button
      type="button"
      variant={isChosen ? "secondary" : "ghost"}
      aria-pressed={isChosen}
      className={cn("justify-start", isWrapping && "h-auto py-1.5 text-left whitespace-normal")}
      onClick={onChoose}
    >
      <CheckIcon aria-hidden="true" className={isChosen ? undefined : "invisible"} />
      {children}
    </Button>
  );
}

function AssigneeName({ assignee }: { assignee?: TaskAssigneeFilter }) {
  if (assignee === undefined) return TASKS_FILTER_ASSIGNEE_LABELS.everyone;
  if (assignee === TASK_ASSIGNEE_MINE) return TASKS_FILTER_ASSIGNEE_LABELS.mine;
  if (assignee === TASK_UNASSIGNED_FILTER) return TASKS_FILTER_ASSIGNEE_LABELS.unassigned;
  return <ChosenMemberName id={assignee} />;
}

function ChosenMemberName({ id }: { id: string }) {
  const query = useMember(id);
  if (query.isPending) return "Loading…";
  if (query.isError) return "Unknown member";
  return <MemberName member={query.data} />;
}

// A member is found by typing a part of the name; the lookup waits for a pause in typing.
function MemberPicker({ assignee, onPick }: { assignee?: TaskAssigneeFilter; onPick: (id: string) => void }) {
  const fieldId = useId();
  const [term, setTerm] = useState("");
  const [search, setSearch] = useState<string>();
  useEffect(() => {
    const timer = setTimeout(
      () => setSearch(TasksFilterRules.searchFromDraft(term)),
      TASKS_FILTER_MEMBER_SEARCH_DELAY_MS,
    );
    return () => clearTimeout(timer);
  }, [term]);
  const query = useMembers({ search });

  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={fieldId}>Find a member</Label>
      <Input id={fieldId} type="search" value={term} placeholder="Part of a name" onChange={(event) => setTerm(event.target.value)} />
      <div aria-live="polite" className="flex max-h-56 flex-col gap-1 overflow-y-auto">
        {query.isPending && <p className="text-muted-foreground px-2 text-sm">Loading members…</p>}
        {query.isError && (
          <p className="text-destructive px-2 text-sm">
            {toBffFailure(query.error).message}
            {" "}
            <Button type="button" variant="link" size="sm" onClick={() => void query.refetch()}>Retry</Button>
          </p>
        )}
        {query.isSuccess && query.data.data.length === 0 && <p className="text-muted-foreground px-2 text-sm">No member matches.</p>}
        {query.isSuccess && query.data.data.map((member) => (
          <AssigneeChoice
            key={member.id}
            isChosen={assignee === member.id}
            onChoose={() => onPick(member.id)}
            isWrapping
          >
            <MemberName member={member} />
          </AssigneeChoice>
        ))}
        {query.isSuccess && query.data.meta.hasNextPage && (
          <p className="text-muted-foreground px-2 text-xs">More members match. Type more of the name.</p>
        )}
      </div>
    </div>
  );
}
