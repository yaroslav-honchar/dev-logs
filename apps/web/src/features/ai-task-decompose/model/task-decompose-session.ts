import type { AiTaskDecompositionInput } from "@packages/contract";

import type {
  TaskDecomposeOutcome,
  TaskSubtasksCreateOutcome,
} from "../lib/task-decompose-outcome";
import type { TaskDecomposeItem, TaskDecomposeItemField } from "../lib/task-decompose-proposals";
import type { TaskDecomposeState } from "./task-decompose-state";

import { TaskDecomposeOutcomes, TaskSubtasksCreateOutcomes } from "../lib/task-decompose-outcome";
import { TaskDecomposeItems } from "../lib/task-decompose-proposals";
import { TaskDecomposeGuard } from "./task-decompose-guard";
import { TaskDecomposeStates } from "./task-decompose-state";

export type TaskDecomposeSend = (input: AiTaskDecompositionInput) => Promise<TaskDecomposeOutcome>;

export type TaskSubtasksSend = (input: {
  readonly taskId: string;
  readonly items: readonly { readonly title: string; readonly description: string }[];
}) => Promise<TaskSubtasksCreateOutcome>;

export type TaskDecomposeSessionDeps = {
  readonly decompose: TaskDecomposeSend;
  readonly createSubtasks: TaskSubtasksSend;
};

// One modal session without React, with both actions injected: idle -> loading -> an outcome or a failure, then the
// proposal list is edited and accepted. One request at a time (decompose or accept); after `cancel` (the modal closed
// or shows another task) an answer changes nothing and the state is empty again. An action that throws or rejects
// ends as the generic failure. The session never touches the task: it has no function that writes it.
export class TaskDecomposeSession {
  private readonly guard = new TaskDecomposeGuard();
  private current: TaskDecomposeState = TaskDecomposeStates.idle;
  private keyCounter = 0;

  constructor(
    private readonly deps: TaskDecomposeSessionDeps,
    private readonly onState: (state: TaskDecomposeState) => void,
  ) {}

  get state(): TaskDecomposeState {
    return this.current;
  }

  decompose(taskId: string): void {
    if (!TaskDecomposeStates.canDecompose(this.current)) return;
    const token = this.guard.begin();

    if (token === undefined) return;
    this.set({ ...this.current, isLoading: true, problem: null });
    void this.runDecompose(taskId).then((outcome) => this.settleDecompose(token, outcome));
  }

  accept(taskId: string): void {
    if (!TaskDecomposeStates.canAccept(this.current) || this.current.result.kind !== "proposals") return;
    const items = TaskDecomposeItems.payload(this.current.result.items);

    if (items === undefined) return;
    const token = this.guard.begin();

    if (token === undefined) return;
    this.set({ ...this.current, isAccepting: true, problem: null });
    void this.runAccept(taskId, items).then((outcome) => this.settleAccept(token, outcome));
  }

  edit(key: string, field: TaskDecomposeItemField, value: string): void {
    this.changeItems((items) => TaskDecomposeItems.edit(items, key, field, value));
  }

  remove(key: string): void {
    this.changeItems((items) => TaskDecomposeItems.remove(items, key));
  }

  // "Reject all" and the close button of an outcome block: the result goes, nothing is created or sent.
  dismiss(): void {
    if (TaskDecomposeStates.isBusy(this.current)) return;
    this.set({ ...this.current, result: TaskDecomposeStates.noResult, problem: null });
  }

  cancel(): void {
    this.guard.cancel();
    this.set(TaskDecomposeStates.idle);
  }

  private changeItems(change: (items: readonly TaskDecomposeItem[]) => readonly TaskDecomposeItem[]): void {
    const { result } = this.current;

    if (result.kind !== "proposals") return;
    this.set({ ...this.current, result: { kind: "proposals", items: change(result.items) }, problem: this.keptProblem() });
  }

  // A failed accept's message goes away once the person changes the list; a decompose failure stays until the next try.
  private keptProblem() {
    return this.current.problem?.source === "decompose" ? this.current.problem : null;
  }

  private async runDecompose(taskId: string): Promise<TaskDecomposeOutcome> {
    try {
      return await this.deps.decompose({ taskId });
    } catch {
      return TaskDecomposeOutcomes.failed;
    }
  }

  private async runAccept(
    taskId: string,
    items: readonly { readonly title: string; readonly description: string }[],
  ): Promise<TaskSubtasksCreateOutcome> {
    try {
      return await this.deps.createSubtasks({ taskId, items });
    } catch {
      return TaskSubtasksCreateOutcomes.failed;
    }
  }

  private settleDecompose(token: number, outcome: TaskDecomposeOutcome): void {
    if (!this.guard.finish(token)) return;

    if (outcome.kind === "outcome") {
      this.set({
        ...this.current,
        isLoading: false,
        result: TaskDecomposeStates.resultOf(outcome.outcome, () => this.nextKey()),
        problem: null,
      });
      return;
    }

    this.set({ ...this.current, isLoading: false, problem: { source: "decompose", failure: outcome.kind } });
  }

  private settleAccept(token: number, outcome: TaskSubtasksCreateOutcome): void {
    if (!this.guard.finish(token)) return;

    if (outcome.kind === "created") {
      this.set({
        ...this.current,
        isAccepting: false,
        createdCount: this.current.createdCount + 1,
        result: TaskDecomposeStates.noResult,
        problem: null,
      });
      return;
    }

    // The list and every edit stay; "unreadable" means the subtasks may exist, so the message says to check first.
    this.set({ ...this.current, isAccepting: false, problem: { source: "accept", failure: outcome.kind } });
  }

  private nextKey(): string {
    this.keyCounter += 1;
    return `proposal-${this.keyCounter}`;
  }

  private set(state: TaskDecomposeState): void {
    this.current = state;
    this.onState(state);
  }
}
