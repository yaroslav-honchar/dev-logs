import { useMutation, useQueryClient } from "@tanstack/react-query";

import { TaskCardFocus } from "../lib";
import { type TaskCardAttempt } from "../model";
import { editTaskAction } from "./task-edit.action";
import { TaskEditRefresh } from "./task-edit.refresh";

// The edit of a board card. Its own callbacks outlive the card (a saved change moves it to another column, so the card
// that started the change is unmounted): once the columns are refreshed and rendered, focus is handed on.
export const useEditTaskCard = (headingId: string) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (attempt: TaskCardAttempt) => editTaskAction(attempt.request),
    onSuccess: async (result, attempt) => {
      await TaskEditRefresh.after(queryClient, result);

      // The cache listeners render in a timeout of their own, queued before this one.
      if (result.ok) setTimeout(() => TaskCardFocus.restore(attempt.request.params.id, headingId), 0);
    },
  });
};
