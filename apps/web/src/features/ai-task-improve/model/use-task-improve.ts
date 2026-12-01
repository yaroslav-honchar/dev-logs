"use client";

import { useEffect, useState } from "react";

import { useImproveTask } from "../api/task-improve.mutation";
import { TaskImproveRequest } from "./task-improve-request";
import { type TaskImproveState, TaskImproveStates } from "./task-improve-state";

// One improve request per form instance; the rules are in `TaskImproveRequest`. The form is mounted only while its
// dialog is open, so leaving it cancels the request: a later answer is dropped.
export const useTaskImprove = () => {
  const mutation = useImproveTask();

  const [state, setState] = useState<TaskImproveState>(TaskImproveStates.idle);
  const [request] = useState(() => new TaskImproveRequest(mutation.mutateAsync, setState));

  useEffect(() => () => request.cancel(), [request]);

  const clear = () => setState(TaskImproveStates.idle);

  return { state, improve: request.start.bind(request), clear };
};
