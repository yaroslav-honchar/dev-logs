"use client";

import { UserXIcon } from "lucide-react";

import { Avatar } from "../../../shared/ui/avatar";
import { MemberChoiceButton } from "./member-choice-button";
import { MemberFinder } from "./member-finder";
import { MemberName } from "./member-name";

type MemberAssigneeChoicesProps = {
  value: string | null;
  onChoose: (memberId: string | null) => void;
};

// "No assignee" and the member finder, the chosen one marked: the body of the assignee picker and of the card menu's
// assignee dialog.
export const MemberAssigneeChoices = ({ value, onChoose }: MemberAssigneeChoicesProps) => {
  return (
    <>
      <MemberChoiceButton
        isChosen={value === null}
        onChoose={() => onChoose(null)}
        leading={<UserXIcon aria-hidden="true" className="text-muted-foreground size-5" />}
      >
        No assignee
      </MemberChoiceButton>
      <MemberFinder
        renderChoice={(member) => (
          <MemberChoiceButton
            isChosen={value === member.id}
            onChoose={() => onChoose(member.id)}
            leading={<Avatar name={member.name} seed={member.id} />}
            isWrapping
          >
            <MemberName member={member} />
          </MemberChoiceButton>
        )}
      />
    </>
  );
};
