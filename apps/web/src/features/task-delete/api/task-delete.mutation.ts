import { useMutation, useQueryClient } from "@tanstack/react-query";

import { deleteTaskAction } from "./task-delete.action";
import { TaskDeleteRefresh } from "./task-delete.refresh";

// The way out of the page runs here, after the refresh, so it happens even if the dialog is gone.
export const useDeleteTask = (onDeleted: () => void) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteTaskAction,
    onSuccess: async (result, request) => {
      await TaskDeleteRefresh.after(queryClient, result, request.params.id);
      if (result.ok) onDeleted();
    },
  });
};
