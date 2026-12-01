import { useMutation, useQueryClient } from "@tanstack/react-query";

import { decomposeTaskAction } from "./task-decompose.action";
import { TaskDecomposeRefresh } from "./task-decompose.refresh";
import { createSubtasksAction } from "./task-subtasks-create.action";

// Stores nothing and refreshes no cache: an outcome is only shown, the task's own fields never change.
export const useDecomposeTask = () => useMutation({ mutationFn: decomposeTaskAction });

export const useCreateSubtasks = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createSubtasksAction,
    onSuccess: (outcome) => TaskDecomposeRefresh.after(queryClient, outcome),
  });
};
