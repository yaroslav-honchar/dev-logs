"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import {
  TaskModalAddress,
  TaskModalFocus,
  TaskModalNavigation,
  type TaskModalState,
  useTaskModalOpenerStore,
} from "../../../entities/task";
import { Button } from "../../../shared/ui/button";
import { Dialog, DialogClose, DialogContent } from "../../../shared/ui/dialog";
import { PAGE_HEADING_ID } from "../../../shared/ui/page-header";
import { TaskModalBody } from "./task-modal-body";

type ShownState = Exclude<TaskModalState, { kind: "closed" }>;

const isSame = (a: ShownState | undefined, b: ShownState): boolean => {
  return a?.kind === b.kind && (a.kind !== "open" || (b.kind === "open" && a.id === b.id));
};

// The task whose id is in the address, over the view the address names. The modal opens and closes by the address
// alone: a click on a row, Escape, the close button, Back and a shared link all end up here.
export const TaskModal = () => {
  const pathname = usePathname() ?? "/";
  const params = useSearchParams();
  const takeOpener = useTaskModalOpenerStore((store) => store.take);

  // The last task stays for the closing animation, after the address no longer has it.
  const [shown, setShown] = useState<ShownState | undefined>();
  const opener = useRef<HTMLElement | null>(null);

  const search = new URLSearchParams(params?.toString());
  const state = TaskModalAddress.read(search);
  const isOpen = state.kind !== "closed";

  if (state.kind !== "closed" && !isSame(shown, state)) setShown(state);

  useEffect(() => {
    if (isOpen) opener.current = takeOpener();
  }, [isOpen, takeOpener]);

  const close = () => {
    TaskModalNavigation.close(TaskModalAddress.href(pathname, search, null));
  };

  const showInstead = (id: string | null) => {
    if (id === null) close();
    else TaskModalNavigation.replace(TaskModalAddress.href(pathname, search, id));
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && close()}>
      <DialogContent
        aria-describedby={undefined}
        showCloseButton={false}
        className="gap-0 p-0 sm:max-w-[640px]"
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          TaskModalFocus.target(opener.current, document.getElementById(PAGE_HEADING_ID))?.focus();
          opener.current = null;
        }}
      >
        {shown !== undefined && (
          <TaskModalBody
            state={shown}
            onDeleted={(parentId) => showInstead(parentId)}
            notFoundAction={<DialogClose asChild><Button type="button" variant="secondary">Close</Button></DialogClose>}
          />
        )}
      </DialogContent>
    </Dialog>
  );
};
