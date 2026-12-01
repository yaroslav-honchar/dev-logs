import type { AiDailyPlan } from "@packages/contract";

import { describe, expect, it, vi } from "vitest";

import type { DailyPlanOutcome } from "../lib/daily-plan-outcome";
import type { DailyPlanState } from "./daily-plan-state";

import { DailyPlanSession } from "./daily-plan-session";
import { DailyPlanStates } from "./daily-plan-state";

const MEMBER = "11111111-1111-4111-8111-111111111111";

const planOf = (title: string): AiDailyPlan => ({
  status: "planned",
  order: [{ task: { id: MEMBER, title, status: "todo", priority: "high", parent: null }, reason: "Highest priority." }],
  blocked: [],
  openCount: 1,
  consideredCount: 1,
});

const deferred = <T>() => {
  let resolve!: (value: T) => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<T>((done, fail) => {
    resolve = done;
    reject = fail;
  });

  return { promise, resolve, reject };
};

const flush = async () => {
  await Promise.resolve();
  await Promise.resolve();
};

const setup = (send: (input: { memberId: string }) => Promise<DailyPlanOutcome>) => {
  const spy = vi.fn(send);
  const states: DailyPlanState[] = [];
  const session = new DailyPlanSession(spy, (state) => states.push(state));

  return { session, spy, states };
};

describe("DailyPlanSession", () => {
  it("starts idle and sends nothing until asked", () => {
    const { session, spy } = setup(() => Promise.resolve({ kind: "plan", plan: planOf("A") }));

    expect(session.state).toEqual(DailyPlanStates.idle);
    expect(spy).not.toHaveBeenCalled();
  });

  it("goes idle -> loading -> plan and sends only the member id", async () => {
    const { session, spy, states } = setup(() => Promise.resolve({ kind: "plan", plan: planOf("A") }));

    session.plan(MEMBER);
    expect(states[0]).toMatchObject({ isLoading: true, plan: null, problem: null });
    await flush();

    expect(spy).toHaveBeenCalledExactlyOnceWith({ memberId: MEMBER });
    expect(session.state).toMatchObject({ isLoading: false, arrivedCount: 1, plan: planOf("A"), problem: null });
  });

  it("sends one request for a double click", async () => {
    const answer = deferred<DailyPlanOutcome>();
    const { session, spy } = setup(() => answer.promise);

    session.plan(MEMBER);
    session.plan(MEMBER);
    expect(spy).toHaveBeenCalledTimes(1);
    answer.resolve({ kind: "plan", plan: planOf("A") });
    await flush();

    session.plan(MEMBER);
    expect(spy).toHaveBeenCalledTimes(2);
  });

  it("keeps the shown plan while the next one loads and replaces it when it arrives", async () => {
    const second = deferred<DailyPlanOutcome>();
    const answers = [Promise.resolve<DailyPlanOutcome>({ kind: "plan", plan: planOf("A") }), second.promise];
    const { session } = setup(() => answers.shift() ?? second.promise);

    session.plan(MEMBER);
    await flush();
    session.plan(MEMBER);
    expect(session.state).toMatchObject({ isLoading: true, plan: planOf("A") });

    second.resolve({ kind: "plan", plan: planOf("B") });
    await flush();
    expect(session.state).toMatchObject({ isLoading: false, arrivedCount: 2, plan: planOf("B") });
  });

  it("keeps the old plan and shows the failure when a new request fails, then clears it on the next try", async () => {
    const answers: DailyPlanOutcome[] = [{ kind: "plan", plan: planOf("A") }, { kind: "unavailable" }, { kind: "plan", plan: planOf("C") }];
    const { session } = setup(() => Promise.resolve(answers.shift() ?? { kind: "failed" }));

    session.plan(MEMBER);
    await flush();
    session.plan(MEMBER);
    await flush();
    expect(session.state).toMatchObject({ plan: planOf("A"), problem: "unavailable", arrivedCount: 1 });
    expect(DailyPlanStates.announcement(session.state)).toMatch(/^AI unavailable/);

    session.plan(MEMBER);
    expect(session.state.problem).toBeNull();
    await flush();
    expect(session.state).toMatchObject({ plan: planOf("C"), problem: null, arrivedCount: 2 });
  });

  it("can be used again after a failure", async () => {
    const { session, spy } = setup(() => Promise.resolve({ kind: "rate-limited" }));

    session.plan(MEMBER);
    await flush();
    session.plan(MEMBER);
    expect(spy).toHaveBeenCalledTimes(2);
  });

  it("turns a rejected or throwing action into the generic failure", async () => {
    const { session } = setup(() => Promise.reject(new Error("network")));

    session.plan(MEMBER);
    await flush();
    expect(session.state).toMatchObject({ isLoading: false, plan: null, problem: "failed" });
  });

  it("drops an answer that arrives after cancel and leaves the state empty", async () => {
    const answer = deferred<DailyPlanOutcome>();
    const { session } = setup(() => answer.promise);

    session.plan(MEMBER);
    session.cancel();
    answer.resolve({ kind: "plan", plan: planOf("A") });
    await flush();

    expect(session.state).toEqual(DailyPlanStates.idle);
  });

  it("drops a shown plan on cancel, and a late failure changes nothing", async () => {
    const answer = deferred<DailyPlanOutcome>();
    const answers = [Promise.resolve<DailyPlanOutcome>({ kind: "plan", plan: planOf("A") }), answer.promise];
    const { session } = setup(() => answers.shift() ?? answer.promise);

    session.plan(MEMBER);
    await flush();
    session.plan(MEMBER);
    session.cancel();
    expect(session.state).toEqual(DailyPlanStates.idle);
    answer.resolve({ kind: "unavailable" });
    await flush();
    expect(session.state).toEqual(DailyPlanStates.idle);
  });

  it("lets a new request start right after cancel while the old answer is still pending", async () => {
    const first = deferred<DailyPlanOutcome>();
    const answers = [first.promise, Promise.resolve<DailyPlanOutcome>({ kind: "plan", plan: planOf("B") })];
    const { session } = setup(() => answers.shift() ?? first.promise);

    session.plan(MEMBER);
    session.cancel();
    session.plan(MEMBER);
    await flush();
    first.resolve({ kind: "plan", plan: planOf("A") });
    await flush();

    expect(session.state.plan).toEqual(planOf("B"));
  });
});

describe("DailyPlanStates.announcement", () => {
  it("is empty at rest, says the wait while loading and the arrival when a plan is shown", () => {
    expect(DailyPlanStates.announcement(DailyPlanStates.idle)).toBe("");
    expect(DailyPlanStates.announcement({ ...DailyPlanStates.idle, isLoading: true })).toBe("Building your plan…");
    expect(DailyPlanStates.announcement({ ...DailyPlanStates.idle, arrivedCount: 1, plan: planOf("A") })).toBe(
      "Your plan is ready: 1 task in the plan.",
    );
  });
});
