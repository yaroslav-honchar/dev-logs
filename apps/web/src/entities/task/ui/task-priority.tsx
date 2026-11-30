import type { TaskPriority } from "@packages/contract";

import { ChevronDownIcon, ChevronUpIcon, MinusIcon } from "lucide-react";

import { cn } from "../../../shared/lib";
import { Badge } from "../../../shared/ui/badge";
import { TASK_PRIORITY_ACCENTS, TASK_PRIORITY_LABELS } from "../config";

const PRIORITY_ICONS = {
  low: ChevronDownIcon,
  medium: MinusIcon,
  high: ChevronUpIcon,
} as const satisfies Record<TaskPriority, typeof MinusIcon>;

type TaskPriorityBadgeProps = {
  priority: TaskPriority;
};

export const TaskPriorityBadge = ({ priority }: TaskPriorityBadgeProps) => {
  const Icon = PRIORITY_ICONS[priority];
  const accent = TASK_PRIORITY_ACCENTS[priority];

  return (
    <Badge variant="ghost" className={cn("text-foreground", accent.tint)}>
      <Icon aria-hidden="true" className={accent.ink} />
      {TASK_PRIORITY_LABELS[priority]}
    </Badge>
  );
};
