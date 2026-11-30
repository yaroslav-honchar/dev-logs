import { HydrationBoundary } from "@tanstack/react-query";
import { cookies } from "next/headers";

import { TaskListOptionsCodec, TaskViews } from "../../../entities/task";
import { CurrentMemberCookie } from "../../../features/current-member";
import { TasksPageSearchParams } from "../lib/search-params";
import { TaskModalPrefetch } from "../lib/task-modal-prefetch";
import { TasksPrefetch } from "../lib/tasks-prefetch";
import { TasksPageContent } from "./tasks-page-content";

type TasksPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export const TasksPage = async ({ searchParams }: TasksPageProps) => {
  const params = TasksPageSearchParams.toUrlSearchParams(await searchParams);
  const options = TaskListOptionsCodec.read(params);
  const [list, modal] = await Promise.all([
    TasksPrefetch.run(options, TaskViews.read(params), CurrentMemberCookie.read(await cookies())),
    TaskModalPrefetch.run(params),
  ]);

  return (
    <HydrationBoundary state={list}>
      <HydrationBoundary state={modal}>
        <TasksPageContent />
      </HydrationBoundary>
    </HydrationBoundary>
  );
};
