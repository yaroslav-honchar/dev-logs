"use client";

import type { Task } from "@packages/contract";

import { TaskWriteFailures } from "../../../entities/task";
import { useSingleFlight } from "../../../shared/lib";
import { Alert, AlertDescription } from "../../../shared/ui/alert";
import { Button } from "../../../shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../../shared/ui/dialog";
import { useDeleteTask } from "../api/task-delete.mutation";
import { TASK_DELETE_NOT_FOUND } from "../config/task-delete.constants";
import { TaskDeleteWarning } from "../model/task-delete-warning";

type TaskDeleteDialogProps = {
  task: Pick<Task, "id" | "title" | "subtaskCount">;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onDeleted: () => void;
  // Where focus goes when the dialog closes: it has no trigger of its own, the menu item that opened it is gone.
  onCloseAutoFocus?: (event: Event) => void;
};

// Controlled: the opener (a menu) owns `open`, and keys it to the task, so the confirmation never offers to delete a
// task it was not opened for.
export const TaskDeleteDialog = ({ task, open, onOpenChange, onDeleted, onCloseAutoFocus }: TaskDeleteDialogProps) => {
  const mutation = useDeleteTask(onDeleted);
  const flight = useSingleFlight();

  const error = TaskWriteFailures.fromMutation(mutation, TASK_DELETE_NOT_FOUND);

  // The dialog stays until the delete answers, so the outcome is never lost to a closed dialog.
  const changeOpen = (next: boolean) => {
    if (mutation.isPending) return;

    // The next opening starts clean: a failure of the last attempt is not shown again.
    if (!next) {
      mutation.reset();
      flight.finish();
    }

    onOpenChange(next);
  };

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogContent onCloseAutoFocus={onCloseAutoFocus}>
        <DialogHeader>
          <DialogTitle>Delete this task?</DialogTitle>
          <DialogDescription className="wrap-anywhere">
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
            onClick={() => {
              if (!flight.start()) return;
              // A deleted task stays locked: the dialog may still be fading out, and a second delete would answer 404.
              mutation.mutate(
                { params: { id: task.id } },
                { onSuccess: (result) => !result.ok && flight.finish(), onError: () => flight.finish() },
              );
            }}
          >
            {mutation.isPending ? "Deleting…" : "Delete task"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
