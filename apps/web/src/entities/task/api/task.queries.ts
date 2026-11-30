import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { type TaskListOptions, TaskListQuery } from "../lib";
import { fetchTaskPage } from "./task.requests";

// The key is the input the API receives, so "mine" of a viewer and that viewer chosen by id are one cached list.
export function useTasks(options: TaskListOptions, viewerId: string) {
  return useQuery({
    queryKey: TaskListQuery.key(options, viewerId),
    placeholderData: keepPreviousData,
    queryFn: ({ signal }) => fetchTaskPage(options, signal),
  });
}
