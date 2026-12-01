import { describe, expect, it, vi } from "vitest";

import type { TaskImproveOutcome } from "../lib/task-improve-outcome";
import type { TaskImproveState } from "./task-improve-state";

import { TaskImproveRequest, type TaskImproveSend } from "./task-improve-request";

const INPUT = { title: "Fix the login", description: "The login page fails when the password has a space." };
const PROPOSAL: TaskImproveOutcome = { kind: "proposal", proposal: { title: "Fix login with spaces", description: "Handle spaces." } };

const deferred = () => {
  let resolve!: (outcome: TaskImproveOutcome) => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<TaskImproveOutcome>((done, fail) => {
    resolve = done;
    reject = fail;
  });

  return { promise, resolve, reject };
};

const setup = (send: TaskImproveSend) => {
  const states: TaskImproveState[] = [];
  const request = new TaskImproveRequest(send, (state) => states.push(state));

  return { request, states };
};

describe("TaskImproveRequest", () => {
  it("sends once on a double call and shows loading, then the proposal", async () => {
    const answer = deferred();
    const send = vi.fn(() => answer.promise);
    const { request, states } = setup(send);

    request.start(INPUT);
    request.start(INPUT);
    answer.resolve(PROPOSAL);
    await answer.promise;
    await Promise.resolve();

    expect(send).toHaveBeenCalledTimes(1);
    expect(states.map((state) => state.kind)).toEqual(["loading", "proposal"]);
  });

  it("accepts a new request once the last one is settled", async () => {
    const send = vi.fn(() => Promise.resolve(PROPOSAL));
    const { request } = setup(send);

    request.start(INPUT);
    await vi.waitFor(() => expect(send).toHaveBeenCalledTimes(1));
    await Promise.resolve();
    request.start(INPUT);

    expect(send).toHaveBeenCalledTimes(2);
  });

  it("changes nothing when the answer comes after cancel", async () => {
    const answer = deferred();
    const { request, states } = setup(() => answer.promise);

    request.start(INPUT);
    request.cancel();
    answer.resolve(PROPOSAL);
    await answer.promise;
    await Promise.resolve();

    expect(states.map((state) => state.kind)).toEqual(["loading"]);
  });

  it("lets the newer request win over an answer of a cancelled one", async () => {
    const first = deferred();
    const second = deferred();
    const answers = [first, second];
    const { request, states } = setup(() => answers.shift()!.promise);

    request.start(INPUT);
    request.cancel();
    request.start(INPUT);
    first.resolve({ kind: "unavailable" });
    second.resolve(PROPOSAL);
    await Promise.all([first.promise, second.promise]);
    await Promise.resolve();

    expect(states.at(-1)).toEqual({ kind: "proposal", proposal: { title: "Fix login with spaces", description: "Handle spaces." } });
    expect(states.filter((state) => state.kind === "failure")).toEqual([]);
  });

  it("ends as the generic failure when the action rejects", async () => {
    const { request, states } = setup(() => Promise.reject(new Error("boom")));

    request.start(INPUT);
    await vi.waitFor(() => expect(states.at(-1)).toEqual({ kind: "failure", failure: "failed" }));
  });

  it("ends as the generic failure when the action throws at once", async () => {
    const { request, states } = setup(() => {
      throw new Error("boom");
    });

    request.start(INPUT);
    await vi.waitFor(() => expect(states.at(-1)).toEqual({ kind: "failure", failure: "failed" }));
  });

  it("maps a failure outcome to its failure state", async () => {
    const { request, states } = setup(() => Promise.resolve({ kind: "rate-limited" }));

    request.start(INPUT);
    await vi.waitFor(() => expect(states.at(-1)).toEqual({ kind: "failure", failure: "rate-limited" }));
  });
});
