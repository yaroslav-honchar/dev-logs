"use client";

import type { Task } from "@packages/contract";

import { MemberAssigneePicker } from "../../../entities/member";
import { type TaskDraft, TaskDrafts, TaskForm, TaskWriteFailures } from "../../../entities/task";
import { useSingleFlight } from "../../../shared/lib";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../../../shared/ui/dialog";
import { useEditTask } from "../api/task-edit.mutation";
import { TASK_EDIT_NOT_FOUND } from "../config/task-edit.constants";

type TaskEditDialogProps = {
  task: Task;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  // Where focus goes when the dialog closes: it has no trigger of its own, the menu item that opened it is gone.
  onCloseAutoFocus?: (event: Event) => void;
};

// Controlled: the opener (a menu) owns `open`, and keys it to the task, so a dialog never edits another task.
export const TaskEditDialog = ({ task, open, onOpenChange, onCloseAutoFocus }: TaskEditDialogProps) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto" onCloseAutoFocus={onCloseAutoFocus}>
        <DialogHeader>
          <DialogTitle>Edit task</DialogTitle>
          <DialogDescription>Change the fields and save. A task cannot be moved under another task.</DialogDescription>
        </DialogHeader>
        <TaskEditForm task={task} onClose={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
};

// Mounted only while the dialog is open, so it starts from the task as shown and a failed save keeps what was typed.
const TaskEditForm = ({ task, onClose }: { task: Task; onClose: () => void }) => {
  const mutation = useEditTask();
  const flight = useSingleFlight();

  const save = (draft: TaskDraft) => {
    const body = TaskDrafts.toUpdateBody(draft, task);

    if (body === undefined) return onClose();
    if (!flight.start()) return;
    mutation.mutate(
      { params: { id: task.id }, body },
      { onSuccess: (result) => result.ok && onClose(), onSettled: () => flight.finish() },
    );
  };

  return (
    <TaskForm
      initial={TaskDrafts.from(task)}
      submitLabel="Save changes"
      pendingLabel="Saving…"
      isPending={mutation.isPending}
      error={TaskWriteFailures.fromMutation(mutation, TASK_EDIT_NOT_FOUND)}
      onCancel={onClose}
      onSubmit={save}
      renderAssignee={(props) => <MemberAssigneePicker {...props} />}
    />
  );
};
