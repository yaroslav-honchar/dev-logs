"use client";

import type { ReactNode } from "react";

import { type TaskImproveFillerProps, TaskImproveSlotProvider } from "../../entities/task";
import { TaskImprove } from "../../features/ai-task-improve";

const renderImprove = (props: TaskImproveFillerProps) => <TaskImprove {...props} />;

// Fills the task form's improve slot with the AI action: the one place the two are linked.
export const TaskImproveProvider = ({ children }: { children: ReactNode }) => {
  return <TaskImproveSlotProvider improve={renderImprove}>{children}</TaskImproveSlotProvider>;
};
