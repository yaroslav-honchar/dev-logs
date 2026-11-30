"use client";

import { ChevronDownIcon } from "lucide-react";
import { useId, useState } from "react";

import { Button } from "../../../shared/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "../../../shared/ui/popover";
import { useMember } from "../api";
import { MemberChoiceButton } from "./member-choice-button";
import { MemberFinder } from "./member-finder";
import { MemberName } from "./member-name";

interface MemberAssigneePickerProps {
  value: string | null;
  onChange: (memberId: string | null) => void;
}

// "No assignee" or any member found by typing part of the name; the chosen member is held by id and shown by name.
export function MemberAssigneePicker({ value, onChange }: MemberAssigneePickerProps) {
  const labelId = useId();
  const [isOpen, setIsOpen] = useState(false);

  function choose(memberId: string | null) {
    onChange(memberId);
    setIsOpen(false);
  }

  return (
    <div className="flex flex-col gap-1.5">
      <span id={labelId} className="text-sm leading-none font-medium">Assignee</span>
      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger asChild>
          <Button type="button" variant="outline" aria-labelledby={`${labelId} ${labelId}-value`} className="justify-between">
            <span id={`${labelId}-value`} className="truncate">{value === null ? "No assignee" : <ChosenMemberName id={value} />}</span>
            <ChevronDownIcon aria-hidden="true" />
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" className="flex w-80 flex-col gap-3">
          <MemberChoiceButton isChosen={value === null} onChoose={() => choose(null)}>No assignee</MemberChoiceButton>
          <MemberFinder
            renderChoice={(member) => (
              <MemberChoiceButton isChosen={value === member.id} onChoose={() => choose(member.id)} isWrapping>
                <MemberName member={member} />
              </MemberChoiceButton>
            )}
          />
        </PopoverContent>
      </Popover>
    </div>
  );
}

function ChosenMemberName({ id }: { id: string }) {
  const query = useMember(id);
  if (query.isPending) return "Loading…";
  if (query.isError) return "Unknown member";
  return <MemberName member={query.data} />;
}
