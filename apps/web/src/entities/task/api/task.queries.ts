import type { TaskPage } from "@packages/contract";

import { keepPreviousData, useInfiniteQuery, useQuery } from "@tanstack/react-query";

import type { TaskStatus } from "../model";

import { TASK_LIST_FIRST_PAGE } from "../config";
import { TaskBoardQuery, type TaskListOptions, TaskListQuery, TaskSubtasksQuery } from "../lib";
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

// One board column: its pages are loaded one at a time ("show more" fetches only the next page of this column).
export const useTaskColumn = (options: TaskListOptions, status: TaskStatus, viewerId: string) => {
  const firstPage: number = TASK_LIST_FIRST_PAGE;

  return useInfiniteQuery({
    queryKey: TaskBoardQuery.key(options, status, viewerId),
    initialPageParam: firstPage,
    placeholderData: keepPreviousData,
    getNextPageParam: (lastPage: TaskPage) => TaskBoardQuery.nextPageParam(lastPage),
    queryFn: ({ pageParam, signal }) => fetchTaskPage(TaskBoardQuery.columnOptions(options, status, pageParam), signal),
  });
};

export type TaskColumnQuery = ReturnType<typeof useTaskColumn>;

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
