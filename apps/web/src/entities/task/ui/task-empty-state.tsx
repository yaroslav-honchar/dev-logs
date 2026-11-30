import type { ReactNode } from "react";

import { ListTodoIcon, SearchXIcon } from "lucide-react";

import { Button } from "../../../shared/ui/button";
import { EmptyState } from "../../../shared/ui/empty-state";

type TaskEmptyStateProps = {
  // What the options were when nothing came back: they match nothing, the period holds nothing, or there are no tasks.
  kind: "filters" | "period" | "none";
  onClearOptions: () => void;
  onShowAll: () => void;
  // The way to create the first task (a feature's button).
  create: ReactNode;
};

// The empty answer of the list and of the board: it says why and offers the way forward (0004 Q-12).
export const TaskEmptyState = ({ kind, onClearOptions, onShowAll, create }: TaskEmptyStateProps) => {
  if (kind === "filters") {
    return (
      <EmptyState icon={<SearchXIcon />} title="No task matches these options" description="Try other options or start over.">
        <Button type="button" variant="secondary" onClick={onClearOptions}>Clear the options</Button>
      </EmptyState>
    );
  }

  if (kind === "period") {
    return (
      <EmptyState icon={<ListTodoIcon />} title="No tasks were created in this period" description="Older tasks may exist.">
        <Button type="button" variant="secondary" onClick={onShowAll}>Show all</Button>
      </EmptyState>
    );
  }

  return (
    <EmptyState icon={<ListTodoIcon />} title="There are no tasks yet" description="Create the first one to get started.">
      {create}
    </EmptyState>
  );
};
