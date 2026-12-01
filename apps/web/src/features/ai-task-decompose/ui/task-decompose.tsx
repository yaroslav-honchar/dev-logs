"use client";

import type { ReactNode } from "react";

import { LoaderCircleIcon, SparklesIcon } from "lucide-react";
import { useEffect, useId, useRef } from "react";

import { Button } from "../../../shared/ui/button";
import {
  TASK_DECOMPOSE_LABEL,
  TASK_DECOMPOSE_PENDING_LABEL,
  TASK_DECOMPOSE_UI_LABELS,
} from "../config/task-decompose.constants";
import { useTaskDecompose } from "../model/use-task-decompose";
import { TaskDecomposeNotice } from "./task-decompose-notice";
import { TaskDecomposeProposals } from "./task-decompose-proposals";

type TaskDecomposeProps = {
  taskId: string;
  // The element that gets focus once the subtasks are created (the modal's "Subtasks" heading, `tabIndex -1`).
  headingId: string;
  // The action goes in the subtasks header, the blocks under it.
  children: (parts: { action: ReactNode; blocks: ReactNode }) => ReactNode;
};

// The decompose action and its outcome blocks for a top-level task's modal. Nothing here changes the task.
export const TaskDecompose = ({ taskId, headingId, children }: TaskDecomposeProps) => {
  const { state, canAccept, announcement, decompose, accept, edit, remove, dismiss } = useTaskDecompose(taskId);

  const hintId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const seenCreated = useRef(0);

  const { isLoading, isAccepting, createdCount, result, problem } = state;
  const hasProposals = result.kind === "proposals";
  // Off, not disabled: the button keeps its focus; a click does nothing.
  const isOff = isLoading || isAccepting || hasProposals;

  useEffect(() => {
    // The session counted a successful create: the list is gone and the new subtasks are in the section.
    const isDone = createdCount > seenCreated.current;

    seenCreated.current = createdCount;
    if (isDone) document.getElementById(headingId)?.focus();
  }, [createdCount, headingId]);

  const start = () => {
    if (isOff) return;
    decompose();
  };

  const close = () => {
    dismiss();
    buttonRef.current?.focus();
  };

  const action = (
    <>
      <Button
        ref={buttonRef}
        type="button"
        variant="ai"
        size="sm"
        aria-disabled={isOff}
        aria-busy={isLoading}
        aria-describedby={hasProposals ? hintId : undefined}
        className="aria-disabled:cursor-not-allowed"
        onClick={start}
      >
        {isLoading ? <LoaderCircleIcon className="animate-spin" aria-hidden /> : <SparklesIcon aria-hidden />}
        {isLoading ? TASK_DECOMPOSE_PENDING_LABEL : TASK_DECOMPOSE_LABEL}
      </Button>
      <span id={hintId} className="sr-only">
        {TASK_DECOMPOSE_UI_LABELS.disabledWhileProposals}
      </span>
    </>
  );

  const blocks = (
    <>
      <p role="status" className={problem === null ? "sr-only" : "type-body text-destructive"}>
        {announcement}
      </p>
      {result.kind === "not-worth-splitting" && (
        <TaskDecomposeNotice
          heading={TASK_DECOMPOSE_UI_LABELS.notWorthHeading}
          isBusy={isLoading}
          onClose={close}
        >
          <p className="type-body whitespace-pre-wrap wrap-anywhere">{result.reason}</p>
        </TaskDecomposeNotice>
      )}
      {result.kind === "needs-detail" && (
        <TaskDecomposeNotice
          heading={TASK_DECOMPOSE_UI_LABELS.needsDetailHeading}
          isBusy={isLoading}
          onClose={close}
        >
          <ul className="flex list-disc flex-col gap-1 pl-5 type-body">
            {result.missingPoints.map((point, index) => (
              <li key={`${index}-${point}`} className="whitespace-pre-wrap wrap-anywhere">{point}</li>
            ))}
          </ul>
          <p className="type-callout text-muted-foreground">{TASK_DECOMPOSE_UI_LABELS.needsDetailHint}</p>
        </TaskDecomposeNotice>
      )}
      {result.kind === "proposals" && (
        <TaskDecomposeProposals
          items={result.items}
          isAccepting={isAccepting}
          canAccept={canAccept}
          onEdit={edit}
          onRemove={remove}
          onReject={close}
          onAccept={accept}
        />
      )}
    </>
  );

  return children({ action, blocks });
};
