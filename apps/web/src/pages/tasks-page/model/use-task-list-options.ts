"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";

import {
  TASK_LIST_FIRST_PAGE,
  type TaskListOptions,
  TaskListOptionsCodec,
  type TaskView,
  TaskViews,
} from "../../../entities/task";
import { TASKS_PAGE_PATH } from "../config/tasks-page.constants";

// The list options and the view live in the address, so a reload, a shared link and the back button keep them.
// `isNavigating` is true while the server renders the new page.
export const useTaskListOptions = () => {
  const params = useSearchParams();
  const router = useRouter();

  const [isNavigating, startNavigation] = useTransition();

  const searchParams = new URLSearchParams(params?.toString());
  const options = TaskListOptionsCodec.read(searchParams);
  const view = TaskViews.read(searchParams);

  const push = (nextOptions: TaskListOptions, nextView: TaskView) => {
    const query = TaskViews.write(TaskListOptionsCodec.write(nextOptions), nextView).toString();

    startNavigation(() => router.push(query === "" ? TASKS_PAGE_PATH : `${TASKS_PAGE_PATH}?${query}`));
  };

  const setOptions = (next: TaskListOptions) => push(next, view);

  // The other view starts at the first page: the board has none.
  const setView = (next: TaskView) => push({ ...options, page: TASK_LIST_FIRST_PAGE }, next);

  return { options, view, setOptions, setView, isNavigating };
};
