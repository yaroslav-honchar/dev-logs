import type { ReactNode } from "react";

import { FileQuestionIcon } from "lucide-react";

import { EmptyState } from "../../../shared/ui/empty-state";

type TaskNotFoundProps = {
  children?: ReactNode;
};

// The way out (close the modal, go to the list) is the caller's.
export const TaskNotFound = ({ children }: TaskNotFoundProps) => {
  return (
    <EmptyState
      icon={<FileQuestionIcon />}
      title="Task not found"
      description="This task does not exist. It may have been deleted, or the address is not right."
    >
      {children}
    </EmptyState>
  );
};
