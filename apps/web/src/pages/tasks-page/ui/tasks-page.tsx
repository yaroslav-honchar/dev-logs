import { HydrationBoundary } from "@tanstack/react-query";
import { cookies } from "next/headers";

import { TaskListOptionsCodec } from "../../../entities/task";
import { CurrentMemberCookie } from "../../../features/current-member";
import { TasksPageSearchParams } from "../lib/search-params";
import { TasksPrefetch } from "../lib/tasks-prefetch";
import { TasksPageContent } from "./tasks-page-content";

interface TasksPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export async function TasksPage({ searchParams }: TasksPageProps) {
  const options = TaskListOptionsCodec.read(TasksPageSearchParams.toUrlSearchParams(await searchParams));
  const state = await TasksPrefetch.run(options, CurrentMemberCookie.read(await cookies()));
  return (
    <HydrationBoundary state={state}>
      <TasksPageContent />
    </HydrationBoundary>
  );
}
