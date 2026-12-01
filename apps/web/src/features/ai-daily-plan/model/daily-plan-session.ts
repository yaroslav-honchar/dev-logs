import type { AiDailyPlanInput } from "@packages/contract";

import type { DailyPlanOutcome } from "../lib/daily-plan-outcome";
import type { DailyPlanState } from "./daily-plan-state";

import { DailyPlanOutcomes } from "../lib/daily-plan-outcome";
import { DailyPlanGuard } from "./daily-plan-guard";
import { DailyPlanStates } from "./daily-plan-state";

export type DailyPlanSend = (input: AiDailyPlanInput) => Promise<DailyPlanOutcome>;

// One page session without React, with the action injected: idle -> loading -> a plan or a failure; asking again keeps
// the shown plan until the new one arrives. One request at a time; after `cancel` (the page left or the person
// changed) an answer changes nothing and the state is empty again. An action that throws or rejects ends as the
// generic failure. The session never touches a task: it has no function that writes one.
export class DailyPlanSession {
  private readonly guard = new DailyPlanGuard();
  private current: DailyPlanState = DailyPlanStates.idle;

  constructor(
    private readonly send: DailyPlanSend,
    private readonly onState: (state: DailyPlanState) => void,
  ) {}

  get state(): DailyPlanState {
    return this.current;
  }

  plan(memberId: string): void {
    const token = this.guard.begin();

    if (token === undefined) return;
    this.set({ ...this.current, isLoading: true, problem: null });
    void this.run(memberId).then((outcome) => this.settle(token, outcome));
  }

  cancel(): void {
    this.guard.cancel();
    this.set(DailyPlanStates.idle);
  }

  private async run(memberId: string): Promise<DailyPlanOutcome> {
    try {
      return await this.send({ memberId });
    } catch {
      return DailyPlanOutcomes.failed;
    }
  }

  private settle(token: number, outcome: DailyPlanOutcome): void {
    if (!this.guard.finish(token)) return;

    if (outcome.kind === "plan") {
      this.set({ isLoading: false, arrivedCount: this.current.arrivedCount + 1, plan: outcome.plan, problem: null });
      return;
    }

    this.set({ ...this.current, isLoading: false, problem: outcome.kind });
  }

  private set(state: DailyPlanState): void {
    this.current = state;
    this.onState(state);
  }
}
