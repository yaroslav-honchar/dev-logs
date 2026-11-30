import type { TaskStatus } from "@packages/contract";

// The statuses in the order a person meets them: the board's columns and every place a status is chosen. The contract's
// enum order is not this one (`blocked` was added last).
export const TASK_STATUS_ORDER = ["blocked", "todo", "in-progress", "done"] as const satisfies readonly TaskStatus[];
