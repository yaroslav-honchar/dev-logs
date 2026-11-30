"use client";

import type { Task } from "@packages/contract";

import { EllipsisIcon } from "lucide-react";
import { useRef, useState } from "react";

import { MemberAssigneeChoices } from "../../../entities/member";
import {
  TASK_PRIORITY_NAMES,
  TASK_STATUS_LABELS,
  TASK_STATUS_ORDER,
  type TaskChange,
  taskPrioritySchema,
  taskStatusSchema,
} from "../../../entities/task";
import { Button } from "../../../shared/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "../../../shared/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "../../../shared/ui/dropdown-menu";
import { TASK_CARD_MENU_BUTTON_CLASS } from "../config/task-edit.constants";
import { TaskCardFocus } from "../lib";

type TaskCardMenuProps = {
  task: Task;
  onChange: (change: TaskChange) => void;
};

// The "⋯" menu of a card: status, priority and the assignee (its own dialog with the member finder). The current
// value is marked by a dot or a name, not by colour. Radix handles the arrows, Enter / Space, Escape and returns focus
// to the button; the assignee dialog hands focus back by hand, its opener is gone with the menu. When a saved change
// moves the card, the button is found again by its task id (`TaskCardFocus`).
export const TaskCardMenu = ({ task, onChange }: TaskCardMenuProps) => {
  const buttonRef = useRef<HTMLButtonElement>(null);

  const [isAssigneeOpen, setIsAssigneeOpen] = useState(false);

  const assigneeId = task.assignee?.id ?? null;

  const chooseAssignee = (memberId: string | null) => {
    setIsAssigneeOpen(false);
    onChange({ field: "assigneeId", value: memberId });
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            ref={buttonRef}
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`Actions for ${task.title}`}
            {...{ [TaskCardFocus.MENU_ATTRIBUTE]: task.id }}
            className={TASK_CARD_MENU_BUTTON_CLASS}
          >
            <EllipsisIcon aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuLabel>Status</DropdownMenuLabel>
          <DropdownMenuRadioGroup
            value={task.status}
            onValueChange={(value) => onChange({ field: "status", value: taskStatusSchema.parse(value) })}
          >
            {TASK_STATUS_ORDER.map((status) => (
              <DropdownMenuRadioItem key={status} value={status}>{TASK_STATUS_LABELS[status]}</DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
          <DropdownMenuSeparator />
          <DropdownMenuLabel>Priority</DropdownMenuLabel>
          <DropdownMenuRadioGroup
            value={task.priority}
            onValueChange={(value) => onChange({ field: "priority", value: taskPrioritySchema.parse(value) })}
          >
            {taskPrioritySchema.options.map((priority) => (
              <DropdownMenuRadioItem key={priority} value={priority}>
                {TASK_PRIORITY_NAMES[priority]}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => setIsAssigneeOpen(true)}>
            <span>Assignee</span>
            <span className="text-muted-foreground ml-auto truncate">{task.assignee?.name ?? "None"}</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <Dialog open={isAssigneeOpen} onOpenChange={setIsAssigneeOpen}>
        <DialogContent
          className="flex max-h-[90vh] flex-col gap-3 overflow-y-auto sm:max-w-sm"
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            buttonRef.current?.focus();
          }}
        >
          <DialogHeader>
            <DialogTitle>Change assignee</DialogTitle>
            <DialogDescription className="truncate">{task.title}</DialogDescription>
          </DialogHeader>
          <MemberAssigneeChoices value={assigneeId} onChoose={chooseAssignee} />
        </DialogContent>
      </Dialog>
    </>
  );
};
