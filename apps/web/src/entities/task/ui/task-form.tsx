"use client";

import type { ReactNode } from "react";

import { useId, useRef, useState } from "react";

import { Alert, AlertDescription } from "../../../shared/ui/alert";
import { Button } from "../../../shared/ui/button";
import { Input } from "../../../shared/ui/input";
import { Label } from "../../../shared/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../../shared/ui/select";
import { Textarea } from "../../../shared/ui/textarea";
import { TASK_PRIORITY_LABELS, TASK_STATUS_LABELS, TASK_STATUS_ORDER } from "../config";
import { type TaskDraft, TaskDrafts, TaskFieldHints, type TaskFieldHintSet } from "../lib";
import { taskPrioritySchema, taskStatusSchema } from "../model";
import { TaskImproveSlot } from "./task-improve-slot";

export type TaskFormAssigneeProps = {
  value: string | null;
  onChange: (assigneeId: string | null) => void;
};

type TaskFormProps = {
  initial: TaskDraft;
  submitLabel: string;
  pendingLabel: string;
  isPending: boolean;
  error?: string;
  onSubmit: (draft: TaskDraft) => void;
  onCancel: () => void;
  // The assignee picker comes from the member entity; a task entity cannot import it, so the feature hands it in.
  renderAssignee: (props: TaskFormAssigneeProps) => ReactNode;
};

// The fields of the create and edit forms. The typed input stays in this component's state until the form is closed,
// whatever the save answers.
export const TaskForm = ({
  initial,
  submitLabel,
  pendingLabel,
  isPending,
  error,
  onSubmit,
  onCancel,
  renderAssignee,
}: TaskFormProps) => {
  const fieldId = useId();
  const titleRef = useRef<HTMLInputElement>(null);
  const descriptionRef = useRef<HTMLTextAreaElement>(null);
  const estimateRef = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState(initial);
  const [hints, setHints] = useState<TaskFieldHintSet>({});

  const change = (patch: Partial<TaskDraft>, hintField?: keyof TaskFieldHintSet) => {
    setDraft((current) => ({ ...current, ...patch }));

    if (hintField !== undefined) {
      setHints((current) => TaskFieldHints.afterEdit(current, hintField, patch[hintField] ?? ""));
    }
  };

  // Accept of a proposal: the person's typing is replaced only here, and the two fields' hints no longer apply.
  const applyProposal = (proposal: { title: string; description: string }) => {
    setDraft((current) => TaskDrafts.withProposal(current, proposal));
    setHints((current) => ({ ...current, title: undefined, description: undefined }));
  };

  const submit = () => {
    const found = TaskFieldHints.check(draft);

    setHints(found);
    if (found.title !== undefined) return titleRef.current?.focus();
    if (found.description !== undefined) return descriptionRef.current?.focus();
    if (found.estimate !== undefined) return estimateRef.current?.focus();
    onSubmit(draft);
  };

  return (
    <form
      className="flex min-w-0 flex-col gap-4 *:min-w-0"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <TaskImproveSlot title={draft.title} description={draft.description} apply={applyProposal}>
        {({ action, proposal }) => (
          <>
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor={`${fieldId}-title`}>Title</Label>
                {action}
              </div>
              <Input
                id={`${fieldId}-title`}
                ref={titleRef}
                value={draft.title}
                autoComplete="off"
                aria-invalid={hints.title !== undefined}
                aria-describedby={hints.title === undefined ? undefined : `${fieldId}-title-hint`}
                onChange={(event) => change({ title: event.target.value }, "title")}
              />
              <FieldHint id={`${fieldId}-title-hint`} text={hints.title} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor={`${fieldId}-description`}>Description</Label>
              <Textarea
                id={`${fieldId}-description`}
                ref={descriptionRef}
                value={draft.description}
                rows={5}
                aria-invalid={hints.description !== undefined}
                aria-describedby={hints.description === undefined ? undefined : `${fieldId}-description-hint`}
                onChange={(event) => change({ description: event.target.value }, "description")}
              />
              <FieldHint id={`${fieldId}-description-hint`} text={hints.description} />
              {proposal}
            </div>
          </>
        )}
      </TaskImproveSlot>
      <div className="grid gap-4 sm:grid-cols-2 *:min-w-0">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`${fieldId}-status`}>Status</Label>
          <Select value={draft.status} onValueChange={(status) => change({ status: taskStatusSchema.parse(status) })}>
            <SelectTrigger id={`${fieldId}-status`} className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>
              {TASK_STATUS_ORDER.map((status) => (
                <SelectItem key={status} value={status}>{TASK_STATUS_LABELS[status]}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={`${fieldId}-priority`}>Priority</Label>
          <Select
            value={draft.priority}
            onValueChange={(priority) => change({ priority: taskPrioritySchema.parse(priority) })}
          >
            <SelectTrigger id={`${fieldId}-priority`} className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>
              {taskPrioritySchema.options.map((priority) => (
                <SelectItem key={priority} value={priority}>{TASK_PRIORITY_LABELS[priority]}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`${fieldId}-estimate`}>Estimate</Label>
        <Input
          id={`${fieldId}-estimate`}
          ref={estimateRef}
          value={draft.estimate}
          placeholder="1d 4h"
          autoComplete="off"
          aria-invalid={hints.estimate !== undefined}
          aria-describedby={hints.estimate === undefined ? undefined : `${fieldId}-estimate-hint`}
          onChange={(event) => change({ estimate: event.target.value }, "estimate")}
        />
        <FieldHint id={`${fieldId}-estimate-hint`} text={hints.estimate} />
      </div>
      {renderAssignee({ value: draft.assigneeId, onChange: (assigneeId) => change({ assigneeId }) })}
      {error !== undefined && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="secondary" onClick={onCancel}>Cancel</Button>
        <Button type="submit" variant="default" disabled={isPending}>{isPending ? pendingLabel : submitLabel}</Button>
      </div>
    </form>
  );
};

const FieldHint = ({ id, text }: { id: string; text?: string }) => {
  return <p id={id} aria-live="polite" className="text-destructive type-body empty:hidden">{text}</p>;
};
