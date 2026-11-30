import type { ReactNode } from "react";

import { XIcon } from "lucide-react";

import { Button } from "../../../shared/ui/button";
import { DialogClose } from "../../../shared/ui/dialog";

type TaskModalBarProps = {
  // Left side: the parent breadcrumb of a subtask.
  start?: ReactNode;
  // Right side, before the close button: the "⋯" menu.
  children?: ReactNode;
};

// The top row of the modal: the shared dialog's own close button is turned off, so the close button joins the "⋯" menu
// in one group (focus order: "⋯", then "×"). It closes through the dialog's `onOpenChange`, like the shared one.
export const TaskModalBar = ({ start, children }: TaskModalBarProps) => {
  return (
    <div className="flex min-w-0 items-center justify-between gap-3 px-3 pt-3">
      <div className="text-muted-foreground type-callout min-w-0 flex-1 truncate">{start}</div>
      <div className="flex shrink-0 items-center gap-1">
        {children}
        <DialogClose asChild>
          <Button type="button" variant="ghost" size="icon" className="text-muted-foreground">
            <XIcon aria-hidden="true" />
            <span className="sr-only">Close</span>
          </Button>
        </DialogClose>
      </div>
    </div>
  );
};
