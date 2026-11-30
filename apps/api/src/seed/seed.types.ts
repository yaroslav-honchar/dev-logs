import type { TaskCreateInput } from "@packages/contract";

export interface SeedSubtask extends Pick<TaskCreateInput, "title" | "description" | "status" | "priority" | "estimateMinutes"> {
  // A name from SEED_MEMBER_NAMES; no assignee when omitted.
  assignee?: string;
}

export interface SeedTask extends SeedSubtask {
  subtasks?: SeedSubtask[];
}

export interface SeedResult {
  memberCount: number;
  taskCount: number;
  subtaskCount: number;
}
