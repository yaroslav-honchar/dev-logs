"use client";

import type { Task } from "@packages/contract";

import { useState } from "react";

import { TaskListMatch, TaskListOptionsCodec } from "../../../entities/task";
import { useCurrentMember } from "../../../features/current-member";
import { TaskCreateButton } from "../../../features/task-create";
import { TaskList } from "../../../widgets/task-list";
import { useTaskListOptions } from "../model/use-task-list-options";
import { TasksPageHiddenNotice } from "./tasks-page-notice";

export function TasksPageContent() {
  const [options, setOptions, isNavigating] = useTaskListOptions();
  const viewer = useCurrentMember();
  // The notice belongs to the list it was shown for: another filter or page removes it.
  const [hidden, setHidden] = useState<{ task: Task; address: string }>();
  const address = TaskListOptionsCodec.write(options).toString();
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 p-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-xl font-semibold">Tasks</h1>
        <TaskCreateButton
          label="New task"
          onCreated={(task) => {
            setHidden(TaskListMatch.includes(task, options, viewer.id) ? undefined : { task, address });
          }}
        />
      </div>
      <div role="status">
        {hidden?.address === address && <TasksPageHiddenNotice task={hidden.task} />}
      </div>
      <TaskList options={options} onOptionsChange={setOptions} isNavigating={isNavigating} />
    </main>
  );
}
