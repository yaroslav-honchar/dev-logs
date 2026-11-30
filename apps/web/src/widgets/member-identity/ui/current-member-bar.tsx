"use client";

import { MemberName } from "../../../entities/member";
import { useCurrentMember } from "../../../features/current-member";
import { Avatar } from "../../../shared/ui/avatar";
import { Button } from "../../../shared/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "../../../shared/ui/dialog";
import { MemberChooser } from "./member-chooser";

// The dialog is keyed by the member: it stays open until the server has rendered the new choice, then it is a new,
// closed dialog and the old name is never shown next to a closed one.
export const CurrentMemberBar = () => {
  const member = useCurrentMember();

  return (
    <div className="flex items-center justify-between gap-2">
      <div className="type-body flex min-w-0 items-center gap-2">
        <Avatar name={member.name} seed={member.id} />
        <MemberName member={member} />
      </div>
      <Dialog key={member.id}>
        <DialogTrigger asChild>
          <Button type="button" variant="ghost" size="sm" aria-label={`Change who I am, now ${member.name}`}>Change</Button>
        </DialogTrigger>
        <DialogContent className="max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Who are you?</DialogTitle>
            <DialogDescription>Pick another member or add yourself.</DialogDescription>
          </DialogHeader>
          <MemberChooser />
        </DialogContent>
      </Dialog>
    </div>
  );
};
