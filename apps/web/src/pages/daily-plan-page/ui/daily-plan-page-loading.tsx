import { PageContent, PageHeader } from "../../../shared/ui/page-header";
import { DAILY_PLAN_PAGE_TITLE } from "../config/daily-plan-page.constants";

export const DailyPlanPageLoading = () => {
  return (
    <PageContent>
      <PageHeader title={DAILY_PLAN_PAGE_TITLE} />
    </PageContent>
  );
};
