import { useMutation, useQueryClient } from "@tanstack/react-query";

import { editTaskAction } from "./task-edit.action";
import { TaskEditRefresh } from "./task-edit.refresh";

export const useEditTask = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: editTaskAction,
    onSuccess: (result) => TaskEditRefresh.after(queryClient, result),
  });
};
