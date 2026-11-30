import type { TaskStatus } from "@packages/contract";

import { CheckIcon } from "lucide-react";

import { cn } from "../../../shared/lib";
import { TASK_STATUS_ACCENTS } from "../config";

type TaskStatusCircleProps = {
  status: TaskStatus;
  className?: string;
};

// The status as a mark: blocked a ring with a bar, to do a ring, in progress a ring half filled, done a filled disc
// with a check. Decorative: the
// status word is always written beside it (AC-FE-02).
export const TaskStatusCircle = ({ status, className }: TaskStatusCircleProps) => {
  return (
    <span
      aria-hidden="true"
      data-status={status}
      className={cn(
        "inline-flex size-[18px] shrink-0 items-center justify-center rounded-full border-[1.5px] border-current",
        TASK_STATUS_ACCENTS[status].ink,
        status === "done" && "bg-current",
        className,
      )}
    >
      {status === "blocked" && <span className="h-[1.5px] w-2 rounded-full bg-current" />}
      {status === "in-progress" && (
        <span className="size-2.5 rounded-full bg-[linear-gradient(90deg,currentColor_50%,transparent_50%)]" />
      )}
      {status === "done" && <CheckIcon strokeWidth={3} className="text-background size-3" />}
    </span>
  );
};
