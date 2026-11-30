"use client";

import type { Task } from "@packages/contract";

import { useState } from "react";

import { MemberAssigneePicker } from "../../../entities/member";
import { type TaskDraft, TaskDrafts, TaskForm, TaskWriteFailures } from "../../../entities/task";
import { Button } from "../../../shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../../../shared/ui/dialog";
import { useEditTask } from "../api/task-edit.mutation";
import { TASK_EDIT_NOT_FOUND } from "../config/task-edit.constants";

type TaskEditButtonProps = {
  task: Task;
};

export const TaskEditButton = ({ task }: TaskEditButtonProps) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild><Button type="button" variant="ghost">Edit</Button></DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit task</DialogTitle>
          <DialogDescription>Change the fields and save. A task cannot be moved under another task.</DialogDescription>
        </DialogHeader>
        <TaskEditForm task={task} onClose={() => setIsOpen(false)} />
      </DialogContent>
    </Dialog>
  );
};

// Mounted only while the dialog is open, so it starts from the task as shown and a failed save keeps what was typed.
const TaskEditForm = ({ task, onClose }: { task: Task; onClose: () => void }) => {
  const mutation = useEditTask();

  const save = (draft: TaskDraft) => {
    const body = TaskDrafts.toUpdateBody(draft, task);

    if (body === undefined) return onClose();
    mutation.mutate({ params: { id: task.id }, body }, { onSuccess: (result) => result.ok && onClose() });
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
