"use client";

import { useCallback, useEffect, useState } from "react";

import { useCreateSubtasks, useDecomposeTask } from "../api/task-decompose.mutation";
import { TaskDecomposeSession } from "./task-decompose-session";
import { type TaskDecomposeState, TaskDecomposeStates } from "./task-decompose-state";

// One decompose session per modal; its rules are in `TaskDecomposeSession`. A change of task or leaving the modal
// cancels it: nothing is kept and a late answer is dropped.
export const useTaskDecompose = (taskId: string) => {
  const decomposeMutation = useDecomposeTask();
  const createMutation = useCreateSubtasks();

  const [state, setState] = useState<TaskDecomposeState>(TaskDecomposeStates.idle);
  const [session] = useState(
    () =>
      new TaskDecomposeSession(
        { decompose: decomposeMutation.mutateAsync, createSubtasks: createMutation.mutateAsync },
        setState,
      ),
  );

  useEffect(() => () => session.cancel(), [session, taskId]);

  const decompose = useCallback(() => session.decompose(taskId), [session, taskId]);
  const accept = useCallback(() => session.accept(taskId), [session, taskId]);
  const edit = useCallback<TaskDecomposeSession["edit"]>((key, field, value) => session.edit(key, field, value), [session]);
  const remove = useCallback((key: string) => session.remove(key), [session]);
  const dismiss = useCallback(() => session.dismiss(), [session]);

  return {
    state,
    canDecompose: TaskDecomposeStates.canDecompose(state),
    canAccept: TaskDecomposeStates.canAccept(state),
    announcement: TaskDecomposeStates.announcement(state),
    decompose,
    accept,
    edit,
    remove,
    dismiss,
  };
};
