"use client";

import { useRouter } from "next/navigation";

import { TaskDetails } from "../../../widgets/task-details";
import { TASK_PAGE_LIST_PATH } from "../config/task-page.constants";
import { TaskPageBack } from "./task-page-back";

export function TaskPageContent({ id }: { id: string }) {
  const router = useRouter();
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 p-6">
      <TaskPageBack />
      <TaskDetails id={id} onDeleted={(parentId) => router.push(parentId === null ? TASK_PAGE_LIST_PATH : `/tasks/${parentId}`)} />
    </main>
  );
}
