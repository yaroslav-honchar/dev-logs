"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";

import { type TaskListOptions, TaskListOptionsCodec } from "../../../entities/task";
import { TASKS_PAGE_PATH } from "../config/tasks-page.constants";

// The list options live in the address, so a reload, a shared link and the back button keep them. `isNavigating` is
// true while the server renders the new page.
export const useTaskListOptions = () => {
  const params = useSearchParams();
  const router = useRouter();

  const [isNavigating, startNavigation] = useTransition();

  const options = TaskListOptionsCodec.read(new URLSearchParams(params?.toString()));

  const setOptions = (next: TaskListOptions) => {
    const query = TaskListOptionsCodec.write(next).toString();

    startNavigation(() => router.push(query === "" ? TASKS_PAGE_PATH : `${TASKS_PAGE_PATH}?${query}`));
  };

  return [options, setOptions, isNavigating] as const;
};
