"use client";

import type { Task } from "@packages/contract";

import { EllipsisIcon, PencilIcon, Trash2Icon } from "lucide-react";
import { useRef, useState } from "react";

import { TaskDeleteDialog } from "../../../features/task-delete";
import { TaskEditDialog } from "../../../features/task-edit";
import { Button } from "../../../shared/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../../../shared/ui/dropdown-menu";

type TaskModalActionsProps = {
  task: Task;
  onDeleted: () => void;
};

type OpenDialog = { kind: "edit" | "delete"; taskId: string };

// The "⋯" menu of the modal: Edit and Delete, each opening its dialog. Radix handles the arrows, Enter / Space and
// Escape and returns focus to the button when the menu closes; a dialog has no trigger (its menu item is gone), so
// focus is handed back to the button by hand. The dialog is open for one task: when the modal moves to another (a
// deleted subtask shows its parent) it closes instead of acting on the wrong task.
export const TaskModalActions = ({ task, onDeleted }: TaskModalActionsProps) => {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [dialog, setDialog] = useState<OpenDialog | undefined>();

  const isOpen = (kind: OpenDialog["kind"]) => dialog?.kind === kind && dialog.taskId === task.id;
  const setOpen = (kind: OpenDialog["kind"]) => (next: boolean) => setDialog(next ? { kind, taskId: task.id } : undefined);

  const returnFocus = (event: Event) => {
    event.preventDefault();
    buttonRef.current?.focus();
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            ref={buttonRef}
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Actions for ${task.title}`}
            className="text-muted-foreground"
          >
            <EllipsisIcon aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-40">
          <DropdownMenuItem onSelect={() => setOpen("edit")(true)}>
            <PencilIcon aria-hidden="true" />
            Edit
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onSelect={() => setOpen("delete")(true)}>
            <Trash2Icon aria-hidden="true" />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <TaskEditDialog
        task={task}
        open={isOpen("edit")}
        onOpenChange={setOpen("edit")}
        onCloseAutoFocus={returnFocus}
      />
      <TaskDeleteDialog
        task={task}
        open={isOpen("delete")}
        onOpenChange={setOpen("delete")}
        onDeleted={onDeleted}
        onCloseAutoFocus={returnFocus}
      />
    </>
  );
};
