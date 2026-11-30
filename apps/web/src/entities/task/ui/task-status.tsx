import type { TaskStatus } from "@packages/contract";

import { CircleCheckIcon, CircleDashedIcon, CircleDotIcon } from "lucide-react";

import { Badge } from "../../../shared/ui/badge";
import { TASK_STATUS_LABELS } from "../config";

const STATUS_ICONS = {
  "todo": CircleDashedIcon,
  "in-progress": CircleDotIcon,
  "done": CircleCheckIcon,
} as const satisfies Record<TaskStatus, typeof CircleDotIcon>;

// Words plus an icon: the status never relies on colour.
export function TaskStatusBadge({ status }: { status: TaskStatus }) {
  const Icon = STATUS_ICONS[status];
  return (
    <Badge variant="outline">
      <Icon aria-hidden="true" />
      {TASK_STATUS_LABELS[status]}
    </Badge>
  );
}
