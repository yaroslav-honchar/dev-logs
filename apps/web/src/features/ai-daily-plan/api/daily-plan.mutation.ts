import { useMutation } from "@tanstack/react-query";

import { planDayAction } from "./daily-plan.action";

// Stores nothing and refreshes no cache: a plan is only shown, no task changes.
export const usePlanDay = () => useMutation({ mutationFn: planDayAction });
