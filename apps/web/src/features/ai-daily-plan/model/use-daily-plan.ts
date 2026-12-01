"use client";

import { useCallback, useEffect, useState } from "react";

import { usePlanDay } from "../api/daily-plan.mutation";
import { DailyPlanSession } from "./daily-plan-session";
import { type DailyPlanState, DailyPlanStates } from "./daily-plan-state";

// One plan session per page and person; its rules are in `DailyPlanSession`. Leaving the page or another person
// cancels it: nothing is kept and a late answer is dropped.
export const useDailyPlan = (memberId: string) => {
  const mutation = usePlanDay();

  const [state, setState] = useState<DailyPlanState>(DailyPlanStates.idle);
  const [session] = useState(() => new DailyPlanSession(mutation.mutateAsync, setState));

  useEffect(() => () => session.cancel(), [session, memberId]);

  const plan = useCallback(() => session.plan(memberId), [session, memberId]);

  return { state, announcement: DailyPlanStates.announcement(state), plan };
};
