"use client";

import { MemberName } from "../../../entities/member";
import { useCurrentMember } from "../../../features/current-member";
import { Button } from "../../../shared/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "../../../shared/ui/dialog";
import { MemberChooser } from "./member-chooser";

// The dialog is keyed by the member: it stays open until the server has rendered the new choice, then it is a new,
// closed dialog and the old name is never shown next to a closed one.
export function CurrentMemberBar() {
  const member = useCurrentMember();
  return (
    <div className="flex items-center gap-2 text-sm">
      <span className="text-muted-foreground">You are</span>
      <MemberName member={member} />
      <Dialog key={member.id}>
        <DialogTrigger asChild>
          <Button type="button" variant="outline" size="sm">Change</Button>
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
}
