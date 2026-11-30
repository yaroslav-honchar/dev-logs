import { taskParamsSchema } from "@packages/contract";
import { HydrationBoundary } from "@tanstack/react-query";
import { notFound } from "next/navigation";

import { TaskPrefetch } from "../lib/task-prefetch";
import { TaskPageContent } from "./task-page-content";

export async function TaskPage({ params }: { params: Promise<{ id: string }> }) {
  const input = taskParamsSchema.safeParse(await params);
  if (!input.success) notFound();
  const { isMissing, state } = await TaskPrefetch.run(input.data.id);
  if (isMissing) notFound();
  return (
    <HydrationBoundary state={state}>
      <TaskPageContent id={input.data.id} />
    </HydrationBoundary>
  );
}
