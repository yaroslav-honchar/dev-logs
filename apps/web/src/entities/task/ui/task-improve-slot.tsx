"use client";

import { createContext, type ReactNode, useContext } from "react";

export type TaskImproveSlotProps = {
  // The text now in the form's fields.
  title: string;
  description: string;
  // Fills the title and the description fields; nothing is saved.
  apply: (proposal: { title: string; description: string }) => void;
};

// The two places the form shows the improvement: the action sits in the title's label row, the proposal under the
// description. Both belong to one request, so the filler builds both and the form puts each where it goes.
export type TaskImproveParts = {
  action: ReactNode;
  proposal: ReactNode;
};

export type TaskImproveFillerProps = TaskImproveSlotProps & {
  children: (parts: TaskImproveParts) => ReactNode;
};

// The form offers the slot and a layer above fills it: an entity cannot import the feature, and the create and edit
// features cannot import each other's feature. The filler returns the element of a component (it may hold hooks)
// that calls `children` with its two parts.
const TaskImproveSlotContext = createContext<((props: TaskImproveFillerProps) => ReactNode) | null>(null);

type TaskImproveSlotProviderProps = {
  improve: (props: TaskImproveFillerProps) => ReactNode;
  children: ReactNode;
};

export const TaskImproveSlotProvider = ({ improve, children }: TaskImproveSlotProviderProps) => {
  return <TaskImproveSlotContext value={improve}>{children}</TaskImproveSlotContext>;
};

// With no filler both parts are empty and the form shows nothing of it.
export const TaskImproveSlot = ({ children, ...props }: TaskImproveFillerProps) => {
  const improve = useContext(TaskImproveSlotContext);

  return improve === null ? children({ action: null, proposal: null }) : improve({ ...props, children });
};
