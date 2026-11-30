"use client";

import type { Task } from "@packages/contract";

import { useState } from "react";

import { MemberAssigneePicker } from "../../../entities/member";
import { TaskDrafts, TaskForm } from "../../../entities/task";
import { Button } from "../../../shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../../../shared/ui/dialog";
import { useCreateTask } from "../api/task-create.mutation";
import { TASK_CREATE_NOT_FOUND, TASK_CREATE_SUBTASK_NOT_FOUND } from "../config/task-create.constants";
import { TaskCreateOutcome } from "../model/task-create-outcome";

interface TaskCreateButtonProps {
  label: string;
  variant?: "default" | "outline";
  // Set for a subtask: the parent is fixed, the form has no way to change it.
  parent?: { id: string; title: string };
  // Called with the saved task, once, when the form closes after a successful save.
  onCreated?: (task: Task) => void;
}

export function TaskCreateButton({ label, variant = "default", parent, onCreated }: TaskCreateButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild><Button type="button" variant={variant}>{label}</Button></DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{parent === undefined ? "Create a task" : "Add a subtask"}</DialogTitle>
          <DialogDescription className="break-words">
            {parent === undefined ? "" : `Subtask of “${parent.title}”. `}
            Only the title is required. A new task is to do, medium priority and unassigned.
          </DialogDescription>
        </DialogHeader>
        <TaskCreateForm parentId={parent?.id} onCreated={onCreated} onClose={() => setIsOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}

// Mounted only while the dialog is open, so a reopened dialog starts empty and a failed save keeps what was typed.
interface TaskCreateFormProps {
  parentId?: string;
  onCreated?: (task: Task) => void;
  onClose: () => void;
}

function TaskCreateForm({ parentId, onCreated, onClose }: TaskCreateFormProps) {
  const mutation = useCreateTask();
  const notFound = parentId === undefined ? TASK_CREATE_NOT_FOUND : TASK_CREATE_SUBTASK_NOT_FOUND;
  return (
    <TaskForm
      initial={TaskDrafts.empty()}
      submitLabel={parentId === undefined ? "Create task" : "Add subtask"}
      pendingLabel={parentId === undefined ? "Creating…" : "Adding…"}
      isPending={mutation.isPending}
      error={TaskCreateOutcome.error(mutation, notFound)}
      onCancel={onClose}
      onSubmit={(draft) => {
        mutation.mutate(TaskDrafts.toCreateRequest(draft, parentId), {
          onSuccess: (result) => {
            if (!TaskCreateOutcome.isCreated(result)) return;
            if (result.ok && result.data.kind === "created") onCreated?.(result.data.task);
            onClose();
          },
        });
      }}
      renderAssignee={(props) => <MemberAssigneePicker {...props} />}
    />
  );
}
