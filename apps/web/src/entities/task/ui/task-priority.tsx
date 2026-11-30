import type { TaskPriority } from "@packages/contract";

import { ChevronDownIcon, ChevronUpIcon, MinusIcon } from "lucide-react";

import { Badge } from "../../../shared/ui/badge";
import { TASK_PRIORITY_LABELS } from "../config";

const PRIORITY_ICONS = {
  low: ChevronDownIcon,
  medium: MinusIcon,
  high: ChevronUpIcon,
} as const satisfies Record<TaskPriority, typeof MinusIcon>;

export function TaskPriorityBadge({ priority }: { priority: TaskPriority }) {
  const Icon = PRIORITY_ICONS[priority];
  return (
    <Badge variant="secondary">
      <Icon aria-hidden="true" />
      {TASK_PRIORITY_LABELS[priority]}
    </Badge>
  );
}
