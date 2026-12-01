"use client";

import type { ReactNode } from "react";

import { useId } from "react";

import { Button } from "../../../shared/ui/button";
import { TASK_DECOMPOSE_UI_LABELS } from "../config/task-decompose.constants";

type TaskDecomposeNoticeProps = {
  heading: string;
  // A request is running: Close is off (aria-disabled), so a click cannot silently do nothing.
  isBusy: boolean;
  onClose: () => void;
  children: ReactNode;
};

// An outcome that has no list: the AI's words as plain text and a close button.
export const TaskDecomposeNotice = ({ heading, isBusy, onClose, children }: TaskDecomposeNoticeProps) => {
  const headingId = useId();

  const close = () => {
    if (isBusy) return;
    onClose();
  };

  return (
    <section
      aria-labelledby={headingId}
      className="flex flex-col gap-2 rounded-lg border bg-card p-3 text-card-foreground"
    >
      <h4 id={headingId} className="type-heading">{heading}</h4>
      {children}
      <div className="flex justify-end">
        <Button type="button" variant="ghost" aria-disabled={isBusy} className="aria-disabled:cursor-not-allowed" onClick={close}>
          {TASK_DECOMPOSE_UI_LABELS.close}
        </Button>
      </div>
    </section>
  );
};
