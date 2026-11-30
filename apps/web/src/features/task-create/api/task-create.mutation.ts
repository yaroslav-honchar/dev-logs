import { useMutation, useQueryClient } from "@tanstack/react-query";

import { createTaskAction } from "./task-create.action";
import { TaskCreateRefresh } from "./task-create.refresh";

export function useCreateTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createTaskAction,
    onSuccess: (result) => TaskCreateRefresh.after(queryClient, result),
  });
}
