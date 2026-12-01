"use client";

import { DailyPlan } from "../../../features/ai-daily-plan";
import { useCurrentMember } from "../../../features/current-member";
import { PageContent, PageHeader } from "../../../shared/ui/page-header";
import { TaskModal } from "../../../widgets/task-modal";
import { DAILY_PLAN_PAGE_INTRO, DAILY_PLAN_PAGE_TITLE } from "../config/daily-plan-page.constants";

// Without a chosen person the app shows "who are you" instead of any page (`CurrentMemberGate`), so the member is
// always known here. Opening the page requests nothing; the plan is built by the action.
export const DailyPlanPage = () => {
  const member = useCurrentMember();

  return (
    <PageContent>
      <PageHeader title={DAILY_PLAN_PAGE_TITLE} />
      <p className="type-body">
        <span className="text-muted-foreground">Plan for </span>
        <span className="font-semibold wrap-anywhere">{member.name}</span>
      </p>
      <p className="type-body text-muted-foreground max-w-prose">{DAILY_PLAN_PAGE_INTRO}</p>
      <DailyPlan key={member.id} memberId={member.id} />
      <TaskModal />
    </PageContent>
  );
};
