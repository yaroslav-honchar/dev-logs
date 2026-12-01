"use client";

import { LoaderCircleIcon, SparklesIcon } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";

import { TaskModalAddress } from "../../../entities/task";
import { Button } from "../../../shared/ui/button";
import {
  DAILY_PLAN_ACTION_LABEL,
  DAILY_PLAN_PENDING_LABEL,
  DAILY_PLAN_UI_LABELS,
} from "../config/daily-plan.constants";
import { DailyPlans } from "../lib/daily-plan-counts";
import { useDailyPlan } from "../model/use-daily-plan";
import { DailyPlanTask } from "./daily-plan-task";

type DailyPlanProps = {
  memberId: string;
};

// The "Plan my day" action and the plan it builds. Nothing is requested until the action is used and nothing here
// changes a task. The caller keys it by the member, so another person starts clean.
export const DailyPlan = ({ memberId }: DailyPlanProps) => {
  const { state, announcement, plan: build } = useDailyPlan(memberId);

  const headingRef = useRef<HTMLHeadingElement>(null);
  const seenArrivals = useRef(0);

  const params = useSearchParams();
  // A task's modal is open over the page: focus stays in it (the live region still announces the plan).
  const isModalOpen = TaskModalAddress.read(new URLSearchParams(params?.toString())).kind !== "closed";
  const isModalOpenRef = useRef(isModalOpen);

  const { isLoading, arrivedCount, plan, problem } = state;

  useEffect(() => {
    isModalOpenRef.current = isModalOpen;
  }, [isModalOpen]);

  useEffect(() => {
    // A new plan arrived: its heading takes focus (the action is where focus was, and the shown plan just changed).
    const isNew = arrivedCount > seenArrivals.current;

    seenArrivals.current = arrivedCount;
    if (isNew && !isModalOpenRef.current) headingRef.current?.focus();
  }, [arrivedCount]);

  // Off, not disabled: the button keeps its focus; a click does nothing.
  const start = () => {
    if (isLoading) return;
    build();
  };

  return (
    <div className="flex flex-col gap-4">
      <div>
        <Button
          type="button"
          variant="ai"
          aria-disabled={isLoading}
          aria-busy={isLoading}
          className="aria-disabled:cursor-not-allowed"
          onClick={start}
        >
          {isLoading ? <LoaderCircleIcon className="animate-spin" aria-hidden /> : <SparklesIcon aria-hidden />}
          {isLoading ? DAILY_PLAN_PENDING_LABEL : DAILY_PLAN_ACTION_LABEL}
        </Button>
      </div>
      <p role="status" className={problem === null ? "sr-only" : "type-body text-destructive"}>
        {announcement}
      </p>
      {plan !== null && (
        <section aria-labelledby="daily-plan-heading" className="flex flex-col gap-4">
          <h2 id="daily-plan-heading" ref={headingRef} tabIndex={-1} className="type-title-2 outline-none">
            {DailyPlans.isNothingToPlan(plan) ? DAILY_PLAN_UI_LABELS.nothingHeading : DAILY_PLAN_UI_LABELS.planHeading}
          </h2>
          {DailyPlans.isNothingToPlan(plan) && <p className="type-body">{DAILY_PLAN_UI_LABELS.nothingText}</p>}
          {DailyPlans.isOnlyBlocked(plan) && <p className="type-body">{DAILY_PLAN_UI_LABELS.onlyBlockedText}</p>}
          {plan.order.length > 0 && (
            <ol aria-label={DAILY_PLAN_UI_LABELS.orderLabel} className="list-decimal pl-6">
              {plan.order.map((item) => (
                <DailyPlanTask
                  key={item.task.id}
                  task={item.task}
                  explanationLabel={DAILY_PLAN_UI_LABELS.reasonLabel}
                  explanation={item.reason}
                />
              ))}
            </ol>
          )}
          {plan.blocked.length > 0 && (
            <section aria-labelledby="daily-plan-blocked-heading" className="flex flex-col gap-1">
              <h3 id="daily-plan-blocked-heading" className="type-heading">{DAILY_PLAN_UI_LABELS.blockedHeading}</h3>
              <ul role="list" aria-label={DAILY_PLAN_UI_LABELS.blockedLabel}>
                {plan.blocked.map((item) => (
                  <DailyPlanTask
                    key={item.task.id}
                    task={item.task}
                    explanationLabel={DAILY_PLAN_UI_LABELS.noteLabel}
                    explanation={item.note}
                  />
                ))}
              </ul>
            </section>
          )}
          {DailyPlans.notInPlanText(plan) !== undefined && (
            <p className="type-callout text-muted-foreground">{DailyPlans.notInPlanText(plan)}</p>
          )}
        </section>
      )}
    </div>
  );
};
