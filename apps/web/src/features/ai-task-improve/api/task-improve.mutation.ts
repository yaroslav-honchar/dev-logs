import { useMutation } from "@tanstack/react-query";

import { improveTaskAction } from "./task-improve.action";

// Stores nothing and refreshes no cache: a proposal is only shown, the dialog's own save writes.
export const useImproveTask = () => useMutation({ mutationFn: improveTaskAction });
