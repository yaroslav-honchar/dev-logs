import type { Task } from "@packages/contract";

import { TaskLink } from "../../../entities/task";

type TasksPageHiddenNoticeProps = {
  task: Task;
};

// A saved task the active options do not show; its live-region parent announces it.
export const TasksPageHiddenNotice = ({ task }: TasksPageHiddenNoticeProps) => {
  return (
    <p className="bg-secondary rounded-lg px-3 py-2 type-body">
      Task created. The current options hide it.
      {" "}
      <TaskLink id={task.id} className="underline underline-offset-4">Open the task</TaskLink>
    </p>
  );
};
