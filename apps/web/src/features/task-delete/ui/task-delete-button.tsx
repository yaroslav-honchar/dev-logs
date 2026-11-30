"use client";

import type { Task } from "@packages/contract";

import { useState } from "react";

import { TaskWriteFailures } from "../../../entities/task";
import { Alert, AlertDescription } from "../../../shared/ui/alert";
import { Button } from "../../../shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../../../shared/ui/dialog";
import { useDeleteTask } from "../api/task-delete.mutation";
import { TASK_DELETE_NOT_FOUND } from "../config/task-delete.constants";
import { TaskDeleteWarning } from "../model/task-delete-warning";

type TaskDeleteButtonProps = {
  task: Pick<Task, "id" | "title" | "subtaskCount">;
  onDeleted: () => void;
};

export const TaskDeleteButton = ({ task, onDeleted }: TaskDeleteButtonProps) => {
  const mutation = useDeleteTask(onDeleted);

  const [isOpen, setIsOpen] = useState(false);

  const error = TaskWriteFailures.fromMutation(mutation, TASK_DELETE_NOT_FOUND);

  // The dialog stays until the delete answers, so the outcome is never lost to a closed dialog.
  const changeOpen = (next: boolean) => {
    if (mutation.isPending) return;
    if (next) mutation.reset();
    setIsOpen(next);
  };

  return (
    <Dialog open={isOpen} onOpenChange={changeOpen}>
      <DialogTrigger asChild><Button type="button" variant="ghost" className="text-destructive hover:text-destructive">Delete</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete this task?</DialogTitle>
          <DialogDescription className="break-words">
            {`“${task.title}” will be deleted. ${TaskDeleteWarning.subtasks(task.subtaskCount)}`}
          </DialogDescription>
        </DialogHeader>
        {error !== undefined && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
        <DialogFooter>
          <Button type="button" variant="secondary" disabled={mutation.isPending} onClick={() => changeOpen(false)}>
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={mutation.isPending}
            onClick={() => mutation.mutate({ params: { id: task.id } })}
          >
            {mutation.isPending ? "Deleting…" : "Delete task"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
