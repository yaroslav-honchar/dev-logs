import type { TaskPriority, TaskStatus } from "@packages/contract";

export type TaskAccent = {
  // The tint behind the badge and the shade of its icon; the word is always shown beside them in the label colour.
  readonly tint: string;
  readonly ink: string;
};

const GRAY = { tint: "bg-mac-gray/15", ink: "text-mac-gray-ink" } as const satisfies TaskAccent;
const BLUE = { tint: "bg-mac-blue/15", ink: "text-mac-blue-ink" } as const satisfies TaskAccent;
const GREEN = { tint: "bg-mac-green/15", ink: "text-mac-green-ink" } as const satisfies TaskAccent;
const PURPLE = { tint: "bg-mac-purple/15", ink: "text-mac-purple-ink" } as const satisfies TaskAccent;
const MINT = { tint: "bg-mac-mint/15", ink: "text-mac-mint-ink" } as const satisfies TaskAccent;
const ORANGE = { tint: "bg-mac-orange/15", ink: "text-mac-orange-ink" } as const satisfies TaskAccent;
const RED = { tint: "bg-mac-red/15", ink: "text-mac-red-ink" } as const satisfies TaskAccent;

// The one place that maps a status or a priority to its accent (0004 Q-3).
export const TASK_STATUS_ACCENTS = {
  "blocked": PURPLE,
  "todo": GRAY,
  "in-progress": BLUE,
  "done": GREEN,
} as const satisfies Record<TaskStatus, TaskAccent>;

export const TASK_PRIORITY_ACCENTS = {
  low: MINT,
  medium: ORANGE,
  high: RED,
} as const satisfies Record<TaskPriority, TaskAccent>;
