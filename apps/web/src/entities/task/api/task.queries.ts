import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { type TaskListOptions, TaskListQuery, TaskSubtasksQuery } from "../lib";
import { taskKeys } from "../model";
import { fetchSubtasks, fetchTask, fetchTaskPage } from "./task.requests";

// The key is the input the API receives, so "mine" of a viewer and that viewer chosen by id are one cached list.
export const useTasks = (options: TaskListOptions, viewerId: string) => {
  return useQuery({
    queryKey: TaskListQuery.key(options, viewerId),
    placeholderData: keepPreviousData,
    queryFn: ({ signal }) => fetchTaskPage(options, signal),
  });
};

export const useTask = (id: string) => {
  return useQuery({
    queryKey: taskKeys.detail(id),
    queryFn: ({ signal }) => fetchTask(id, signal),
  });
};

export const useSubtasks = (parentId: string, isEnabled = true) => {
  return useQuery({
    enabled: isEnabled,
    queryKey: TaskSubtasksQuery.key(parentId),
    queryFn: ({ signal }) => fetchSubtasks(parentId, signal),
  });
};
