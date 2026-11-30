"use client";

import { TASK_UNASSIGNED_FILTER } from "@packages/contract";
import { ChevronDownIcon } from "lucide-react";
import { useId, useState } from "react";

import { MemberChoiceButton, MemberFinder, MemberName, useMember } from "../../../entities/member";
import { TASK_ASSIGNEE_MINE, type TaskAssigneeFilter } from "../../../entities/task";
import { Button } from "../../../shared/ui/button";
import { Label } from "../../../shared/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "../../../shared/ui/popover";
import { TASKS_FILTER_ASSIGNEE_LABELS } from "../config/tasks-filter.constants";

type TasksAssigneeFilterProps = {
  assignee?: TaskAssigneeFilter;
  onAssigneeChange: (assignee: TaskAssigneeFilter | undefined) => void;
};

export const TasksAssigneeFilter = ({ assignee, onAssigneeChange }: TasksAssigneeFilterProps) => {
  const labelId = useId();
  const [isOpen, setIsOpen] = useState(false);

  const choose = (next: TaskAssigneeFilter | undefined) => {
    onAssigneeChange(next);
    setIsOpen(false);
  };

  return (
    <>
      <Label id={labelId}>Assignee</Label>
      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger asChild>
          <Button type="button" variant="outline" aria-labelledby={`${labelId} ${labelId}-value`} className="w-full min-w-0 justify-between">
            <span id={`${labelId}-value`} className="truncate"><TasksAssigneeName assignee={assignee} /></span>
            <ChevronDownIcon aria-hidden="true" />
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" className="flex w-80 flex-col gap-3">
          <div className="flex flex-col gap-1">
            <MemberChoiceButton isChosen={assignee === undefined} onChoose={() => choose(undefined)}>
              {TASKS_FILTER_ASSIGNEE_LABELS.everyone}
            </MemberChoiceButton>
            <MemberChoiceButton isChosen={assignee === TASK_ASSIGNEE_MINE} onChoose={() => choose(TASK_ASSIGNEE_MINE)}>
              {TASKS_FILTER_ASSIGNEE_LABELS.mine}
            </MemberChoiceButton>
            <MemberChoiceButton
              isChosen={assignee === TASK_UNASSIGNED_FILTER}
              onChoose={() => choose(TASK_UNASSIGNED_FILTER)}
            >
              {TASKS_FILTER_ASSIGNEE_LABELS.unassigned}
            </MemberChoiceButton>
          </div>
          <MemberFinder
            renderChoice={(member) => (
              <MemberChoiceButton isChosen={assignee === member.id} onChoose={() => choose(member.id)} isWrapping>
                <MemberName member={member} />
              </MemberChoiceButton>
            )}
          />
        </PopoverContent>
      </Popover>
    </>
  );
};

type TasksAssigneeNameProps = {
  assignee?: TaskAssigneeFilter;
};

export const TasksAssigneeName = ({ assignee }: TasksAssigneeNameProps) => {
  if (assignee === undefined) return TASKS_FILTER_ASSIGNEE_LABELS.everyone;
  if (assignee === TASK_ASSIGNEE_MINE) return TASKS_FILTER_ASSIGNEE_LABELS.mine;
  if (assignee === TASK_UNASSIGNED_FILTER) return TASKS_FILTER_ASSIGNEE_LABELS.unassigned;
  return <ChosenMemberName id={assignee} />;
};

const ChosenMemberName = ({ id }: { id: string }) => {
  const query = useMember(id);

  if (query.isPending) return "Loading…";
  if (query.isError) return "Unknown member";
  return <MemberName member={query.data} />;
};
