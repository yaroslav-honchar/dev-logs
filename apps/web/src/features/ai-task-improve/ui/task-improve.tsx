"use client";

import { InfoIcon, LoaderCircleIcon, SparklesIcon } from "lucide-react";
import { useId, useRef } from "react";

import { type TaskImproveFillerProps } from "../../../entities/task";
import { Button } from "../../../shared/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "../../../shared/ui/tooltip";
import {
  TASK_IMPROVE_INFO_LABEL,
  TASK_IMPROVE_LABEL,
  TASK_IMPROVE_PENDING_LABEL,
  TASK_IMPROVE_PROPOSAL_LABELS,
  TASK_IMPROVE_REQUIREMENTS,
} from "../config/task-improve.constants";
import { TaskImproveRules } from "../model/task-improve-rules";
import { TaskImproveStates } from "../model/task-improve-state";
import { useTaskImprove } from "../model/use-task-improve";

// The action and its proposal block, given the text now in the form's fields; the form puts the action in the title's
// label row and the proposal under the description (`children` receives both). The fields change only through `apply`,
// which Accept calls; nothing is saved here.
export const TaskImprove = ({
  title,
  description,
  apply,
  children,
}: TaskImproveFillerProps) => {
  const { state, improve, clear } = useTaskImprove();

  const hintId = useId();
  const headingId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);

  const isLoading = state.kind === "loading";
  const canImprove = TaskImproveRules.canImprove(title, description);
  // Off, not disabled: the button keeps its focus and its description; a click does nothing.
  const isOff = isLoading || !canImprove;

  const start = () => {
    if (isOff) return;
    improve({ title, description });
  };

  const close = (onClosed?: () => void) => {
    onClosed?.();
    clear();
    buttonRef.current?.focus();
  };

  const action = (
    <div className="flex items-center gap-1">
      <Button
        ref={buttonRef}
        type="button"
        variant="ai"
        size="sm"
        aria-disabled={isOff}
        aria-busy={isLoading}
        aria-describedby={hintId}
        className="aria-disabled:cursor-not-allowed"
        onClick={start}
      >
        {isLoading
          ? (
              <LoaderCircleIcon className="animate-spin" aria-hidden />
            )
          : (
              <SparklesIcon aria-hidden />
            )}
        {isLoading ? TASK_IMPROVE_PENDING_LABEL : TASK_IMPROVE_LABEL}
      </Button>
      <span id={hintId} className="sr-only">
        {TASK_IMPROVE_REQUIREMENTS}
      </span>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            aria-label={TASK_IMPROVE_INFO_LABEL}
            className="text-muted-foreground"
          >
            <InfoIcon aria-hidden />
          </Button>
        </TooltipTrigger>
        <TooltipContent
          align="end"
          sideOffset={4}
          className="max-w-64 type-callout"
        >
          {TASK_IMPROVE_REQUIREMENTS}
        </TooltipContent>
      </Tooltip>
    </div>
  );

  const proposal = (
    <>
      <p
        role="status"
        className={
          state.kind === "failure" ? "type-body text-destructive" : "sr-only"
        }
      >
        {TaskImproveStates.announcement(state)}
      </p>
      {state.kind === "proposal" && (
        <section
          aria-labelledby={headingId}
          className="flex flex-col gap-3 rounded-lg border bg-card p-3 text-card-foreground"
        >
          <h3 id={headingId} className="type-heading">
            {TASK_IMPROVE_PROPOSAL_LABELS.heading}
          </h3>
          <div className="flex flex-col gap-0.5">
            <p className="type-caption text-muted-foreground">
              {TASK_IMPROVE_PROPOSAL_LABELS.title}
            </p>
            <p className="type-body wrap-anywhere">{state.proposal.title}</p>
          </div>
          <div className="flex flex-col gap-0.5">
            <p className="type-caption text-muted-foreground">
              {TASK_IMPROVE_PROPOSAL_LABELS.description}
            </p>
            <p className="type-body whitespace-pre-wrap wrap-anywhere">
              {state.proposal.description}
            </p>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => close()}>
              {TASK_IMPROVE_PROPOSAL_LABELS.dismiss}
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => close(() => apply(state.proposal))}
            >
              {TASK_IMPROVE_PROPOSAL_LABELS.accept}
            </Button>
          </div>
        </section>
      )}
    </>
  );

  return children({ action, proposal });
};
