"use client";

import { TaskCreateButton } from "../../../features/task-create";
import { TaskList } from "../../../widgets/task-list";
import { useTaskListOptions } from "../model/use-task-list-options";

export function TasksPageContent() {
  const [options, setOptions, isNavigating] = useTaskListOptions();
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 p-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-xl font-semibold">Tasks</h1>
        <TaskCreateButton label="New task" />
      </div>
      <TaskList options={options} onOptionsChange={setOptions} isNavigating={isNavigating} />
    </main>
  );
}
