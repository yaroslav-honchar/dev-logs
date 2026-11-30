import type { TaskStatus } from "@packages/contract";

import { CircleCheckIcon, CircleDashedIcon, CircleDotIcon } from "lucide-react";

import { cn } from "../../../shared/lib";
import { Badge } from "../../../shared/ui/badge";
import { TASK_STATUS_ACCENTS, TASK_STATUS_LABELS } from "../config";

const STATUS_ICONS = {
  "todo": CircleDashedIcon,
  "in-progress": CircleDotIcon,
  "done": CircleCheckIcon,
} as const satisfies Record<TaskStatus, typeof CircleDotIcon>;

// Word, icon and tint: the status never relies on colour.
export function TaskStatusBadge({ status }: { status: TaskStatus }) {
  const Icon = STATUS_ICONS[status];
  const accent = TASK_STATUS_ACCENTS[status];
  return (
    <Badge variant="ghost" className={cn("text-foreground", accent.tint)}>
      <Icon aria-hidden="true" className={accent.ink} />
      {TASK_STATUS_LABELS[status]}
    </Badge>
  );
}
