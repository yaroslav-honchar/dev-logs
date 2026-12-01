"use client";

import { ChevronRightIcon, LoaderCircleIcon, XIcon } from "lucide-react";
import { memo, useCallback, useId, useRef, useState } from "react";

import { Button } from "../../../shared/ui/button";
import { Input } from "../../../shared/ui/input";
import { Label } from "../../../shared/ui/label";
import { Textarea } from "../../../shared/ui/textarea";
import { TASK_DECOMPOSE_UI_LABELS } from "../config/task-decompose.constants";
import { type TaskDecomposeItem, type TaskDecomposeItemField, TaskDecomposeItems } from "../lib/task-decompose-proposals";

type TaskDecomposeProposalsProps = {
  items: readonly TaskDecomposeItem[];
  isAccepting: boolean;
  canAccept: boolean;
  onEdit: (key: string, field: TaskDecomposeItemField, value: string) => void;
  onRemove: (key: string) => void;
  onReject: () => void;
  onAccept: () => void;
};

// The editable proposal list. While a create request runs the fieldset is disabled, so the list cannot change under it.
export const TaskDecomposeProposals = ({
  items,
  isAccepting,
  canAccept,
  onEdit,
  onRemove,
  onReject,
  onAccept,
}: TaskDecomposeProposalsProps) => {
  const headingId = useId();
  const headingRef = useRef<HTMLHeadingElement>(null);

  const remove = useCallback(
    (key: string) => {
      onRemove(key);
      // The removed row takes its button with it; the heading is a stable place for focus.
      headingRef.current?.focus();
    },
    [onRemove],
  );

  const accept = () => {
    if (!canAccept) return;
    onAccept();
  };

  const reject = () => {
    if (isAccepting) return;
    onReject();
  };

  return (
    <section
      aria-labelledby={headingId}
      aria-busy={isAccepting}
      className="flex flex-col gap-3 rounded-lg border bg-card p-3 text-card-foreground"
    >
      <div className="flex flex-col gap-0.5">
        <h4 ref={headingRef} id={headingId} tabIndex={-1} className="type-heading outline-none focus-visible:underline">
          {TASK_DECOMPOSE_UI_LABELS.proposalsHeading}
        </h4>
        <p className="type-callout text-muted-foreground">{TASK_DECOMPOSE_UI_LABELS.proposalsHint}</p>
      </div>
      <fieldset disabled={isAccepting} className="m-0 min-w-0 border-0 p-0">
        <legend className="sr-only">{TASK_DECOMPOSE_UI_LABELS.proposalsHeading}</legend>
        <ol className="flex flex-col gap-1.5">
          {items.map((item) => (
            <TaskDecomposeProposal key={item.key} item={item} onEdit={onEdit} onRemove={remove} />
          ))}
        </ol>
      </fieldset>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" aria-disabled={isAccepting} onClick={reject}>
          {TASK_DECOMPOSE_UI_LABELS.rejectAll}
        </Button>
        <Button
          type="button"
          variant="secondary"
          aria-disabled={!canAccept || isAccepting}
          aria-busy={isAccepting}
          className="aria-disabled:cursor-not-allowed aria-disabled:opacity-60"
          onClick={accept}
        >
          {isAccepting && <LoaderCircleIcon className="animate-spin" aria-hidden />}
          {isAccepting ? TASK_DECOMPOSE_UI_LABELS.accepting : TaskDecomposeItems.acceptLabel(items.length)}
        </Button>
      </div>
    </section>
  );
};

type TaskDecomposeProposalProps = {
  item: TaskDecomposeItem;
  onEdit: TaskDecomposeProposalsProps["onEdit"];
  onRemove: (key: string) => void;
};

// One proposal: a header button that opens its fields (`aria-expanded`, `aria-controls`) and a remove button.
// Memoised: a keystroke changes one item, the other rows keep their props and do not render again.
const TaskDecomposeProposal = memo(({ item, onEdit, onRemove }: TaskDecomposeProposalProps) => {
  const [isOpen, setIsOpen] = useState(false);

  const panelId = useId();
  const titleId = useId();
  const descriptionId = useId();
  const titleErrorId = useId();
  const descriptionErrorId = useId();

  const errors = TaskDecomposeItems.errors(item);
  const hasErrors = errors.title !== undefined || errors.description !== undefined;

  return (
    <li className="rounded-md border bg-background">
      <div className="flex items-center gap-1 pr-1">
        <button
          type="button"
          aria-expanded={isOpen}
          aria-controls={panelId}
          className="flex min-w-0 flex-1 items-center gap-1.5 rounded-md px-2 py-1.5 text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
          onClick={() => setIsOpen((open) => !open)}
        >
          <ChevronRightIcon
            aria-hidden
            className={`size-4 shrink-0 text-muted-foreground transition-transform ${isOpen ? "rotate-90" : ""}`}
          />
          <span className="min-w-0 flex-1 type-body wrap-anywhere">
            {item.title.trim() === "" ? <span className="text-muted-foreground">{TASK_DECOMPOSE_UI_LABELS.untitledProposal}</span> : item.title}
          </span>
          {hasErrors && <span className="shrink-0 type-callout text-destructive">{TASK_DECOMPOSE_UI_LABELS.needsFix}</span>}
        </button>
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          aria-label={TaskDecomposeItems.removeLabel(item)}
          className="text-muted-foreground"
          onClick={() => onRemove(item.key)}
        >
          <XIcon aria-hidden />
        </Button>
      </div>
      <div id={panelId} hidden={!isOpen} className="flex flex-col gap-3 border-t p-2">
        <div className="flex flex-col gap-1">
          <Label htmlFor={titleId}>{TASK_DECOMPOSE_UI_LABELS.titleField}</Label>
          <Input
            id={titleId}
            value={item.title}
            aria-invalid={errors.title !== undefined}
            aria-describedby={errors.title === undefined ? undefined : titleErrorId}
            onChange={(event) => onEdit(item.key, "title", event.target.value)}
          />
          {errors.title !== undefined && <p id={titleErrorId} className="type-callout text-destructive">{errors.title}</p>}
        </div>
        <div className="flex flex-col gap-1">
          <Label htmlFor={descriptionId}>{TASK_DECOMPOSE_UI_LABELS.descriptionField}</Label>
          <Textarea
            id={descriptionId}
            value={item.description}
            aria-invalid={errors.description !== undefined}
            aria-describedby={errors.description === undefined ? undefined : descriptionErrorId}
            onChange={(event) => onEdit(item.key, "description", event.target.value)}
          />
          {errors.description !== undefined && (
            <p id={descriptionErrorId} className="type-callout text-destructive">{errors.description}</p>
          )}
        </div>
      </div>
    </li>
  );
});

TaskDecomposeProposal.displayName = "TaskDecomposeProposal";
