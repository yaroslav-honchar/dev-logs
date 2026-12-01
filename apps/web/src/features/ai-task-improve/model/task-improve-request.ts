import type { AiTaskImprovementInput } from "@packages/contract";

import type { TaskImproveOutcome } from "../lib/task-improve-outcome";
import type { TaskImproveState } from "./task-improve-state";

import { TaskImproveOutcomes } from "../lib/task-improve-outcome";
import { TaskImproveGuard } from "./task-improve-guard";
import { TaskImproveStates } from "./task-improve-state";

export type TaskImproveSend = (input: AiTaskImprovementInput) => Promise<TaskImproveOutcome>;

// One request at a time for one form, without React, with the action injected. A second `start` while
// one runs does nothing; after `cancel` (the form went away) or when a newer request began, an answer changes nothing;
// an action that throws or rejects ends as the generic failure.
export class TaskImproveRequest {
  private readonly guard = new TaskImproveGuard();

  constructor(
    private readonly send: TaskImproveSend,
    private readonly onState: (state: TaskImproveState) => void,
  ) {}

  start(input: AiTaskImprovementInput): void {
    const token = this.guard.begin();

    if (token === undefined) return;
    this.onState(TaskImproveStates.loading);
    void this.run(input).then((outcome) => this.settle(token, outcome));
  }

  cancel(): void {
    this.guard.cancel();
  }

  private async run(input: AiTaskImprovementInput): Promise<TaskImproveOutcome> {
    try {
      return await this.send(input);
    } catch {
      return TaskImproveOutcomes.failed;
    }
  }

  private settle(token: number, outcome: TaskImproveOutcome): void {
    if (!this.guard.finish(token)) return;
    this.onState(TaskImproveStates.after(outcome));
  }
}
