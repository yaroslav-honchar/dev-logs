import { describe, expect, it, vi } from "vitest";

import type { TaskDecomposeOutcome, TaskSubtasksCreateOutcome } from "../lib/task-decompose-outcome";
import type { TaskDecomposeState } from "./task-decompose-state";

import { TaskDecomposeSession, type TaskDecomposeSessionDeps } from "./task-decompose-session";
import { TaskDecomposeStates } from "./task-decompose-state";

const PROPOSALS: TaskDecomposeOutcome = {
  kind: "outcome",
  outcome: {
    kind: "proposals",
    proposals: [
      { title: "Design the schema", description: "Tables." },
      { title: "Write the endpoint", description: "Route." },
      { title: "Add the tests", description: "Cases." },
    ],
  },
};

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

const setup = (deps: Partial<TaskDecomposeSessionDeps> = {}) => {
  const decompose = vi.fn(deps.decompose ?? (() => Promise.resolve(PROPOSALS)));
  const createSubtasks = vi.fn(deps.createSubtasks ?? (() => Promise.resolve<TaskSubtasksCreateOutcome>({ kind: "created" })));
  const states: TaskDecomposeState[] = [];
  const session = new TaskDecomposeSession({ decompose, createSubtasks }, (state) => states.push(state));

  return { session, decompose, createSubtasks, states };
};

const shown = async (session: TaskDecomposeSession) => {
  session.decompose("t1");
  await flush();
};

const keysOf = (session: TaskDecomposeSession) =>
  session.state.result.kind === "proposals" ? session.state.result.items.map((item) => item.key) : [];

describe("TaskDecomposeSession decompose", () => {
  it("goes idle -> loading -> proposals with distinct stable keys", async () => {
    const { session, decompose } = setup();

    session.decompose("t1");
    expect(session.state.isLoading).toBe(true);
    await flush();

    expect(decompose).toHaveBeenCalledWith({ taskId: "t1" });
    expect(session.state.isLoading).toBe(false);
    expect(session.state.result.kind).toBe("proposals");
    expect(new Set(keysOf(session)).size).toBe(3);
  });

  it("sends once on a double call", async () => {
    const answer = deferred<TaskDecomposeOutcome>();
    const { session, decompose } = setup({ decompose: () => answer.promise });

    session.decompose("t1");
    session.decompose("t1");
    answer.resolve(PROPOSALS);
    await flush();

    expect(decompose).toHaveBeenCalledTimes(1);
  });

  it("shows the reason of not-worth-splitting and the points of needs-detail", async () => {
    const notWorth = setup({ decompose: () => Promise.resolve({ kind: "outcome", outcome: { kind: "not-worth-splitting", reason: "It is one step." } }) });

    await shown(notWorth.session);
    expect(notWorth.session.state.result).toEqual({ kind: "not-worth-splitting", reason: "It is one step." });

    const detail = setup({ decompose: () => Promise.resolve({ kind: "outcome", outcome: { kind: "needs-detail", missingPoints: ["Which page?"] } }) });

    await shown(detail.session);
    expect(detail.session.state.result).toEqual({ kind: "needs-detail", missingPoints: ["Which page?"] });
  });

  it("dismisses an outcome block and rejects all without any request", async () => {
    const { session, createSubtasks } = setup();

    await shown(session);
    session.dismiss();

    expect(session.state.result.kind).toBe("none");
    expect(createSubtasks).not.toHaveBeenCalled();
  });

  it("ends a failure with its kind, ends a throwing action as failed, and allows another try", async () => {
    const { session, decompose } = setup({ decompose: () => Promise.resolve({ kind: "unavailable" }) });

    await shown(session);
    expect(session.state.problem).toEqual({ source: "decompose", failure: "unavailable" });
    expect(TaskDecomposeStates.announcement(session.state)).toMatch(/^AI unavailable/);
    session.decompose("t1");
    expect(decompose).toHaveBeenCalledTimes(2);

    const throwing = setup({ decompose: () => Promise.reject(new Error("boom")) });

    await shown(throwing.session);
    expect(throwing.session.state.problem).toEqual({ source: "decompose", failure: "failed" });
  });

  it("keeps a shown list when a new decompose fails", async () => {
    const answers = [Promise.resolve(PROPOSALS), Promise.resolve<TaskDecomposeOutcome>({ kind: "rate-limited" })];
    const { session } = setup({ decompose: () => answers.shift() ?? Promise.resolve(PROPOSALS) });

    await shown(session);
    session.edit(keysOf(session)[0] ?? "", "title", "Edited");
    await shown(session);

    expect(session.state.problem).toEqual({ source: "decompose", failure: "rate-limited" });
    expect(session.state.result.kind === "proposals" && session.state.result.items[0]?.title).toBe("Edited");
  });

  it("ignores an answer that arrives after cancel and leaves an empty state", async () => {
    const answer = deferred<TaskDecomposeOutcome>();
    const { session } = setup({ decompose: () => answer.promise });

    session.decompose("t1");
    session.cancel();
    answer.resolve(PROPOSALS);
    await flush();

    expect(session.state).toBe(TaskDecomposeStates.idle);
  });

  it("clears a shown outcome on cancel (modal reopened)", async () => {
    const { session } = setup();

    await shown(session);
    session.cancel();

    expect(session.state).toBe(TaskDecomposeStates.idle);
  });
});

describe("TaskDecomposeSession edit and accept", () => {
  it("keeps edits by key after a remove and disables accept on an invalid item or an empty list", async () => {
    const { session } = setup();

    await shown(session);
    const [first, second, third] = keysOf(session);

    session.remove(first ?? "");
    session.edit(third ?? "", "title", "   ");
    expect(keysOf(session)).toEqual([second, third]);
    expect(TaskDecomposeStates.canAccept(session.state)).toBe(false);

    session.edit(third ?? "", "title", "Fixed");
    expect(TaskDecomposeStates.canAccept(session.state)).toBe(true);
    session.remove(second ?? "");
    session.remove(third ?? "");
    expect(TaskDecomposeStates.canAccept(session.state)).toBe(false);
  });

  it("sends one create request with the kept, edited items in list order, then closes the list", async () => {
    const { session, createSubtasks } = setup();

    await shown(session);
    const [first, second] = keysOf(session);

    session.remove(second ?? "");
    session.edit(first ?? "", "description", "");
    session.accept("t1");
    session.accept("t1");
    await flush();

    expect(createSubtasks).toHaveBeenCalledTimes(1);
    expect(createSubtasks).toHaveBeenCalledWith({
      taskId: "t1",
      items: [
        { title: "Design the schema", description: "" },
        { title: "Add the tests", description: "Cases." },
      ],
    });
    expect(session.state.result.kind).toBe("none");
    expect(session.state.isAccepting).toBe(false);
    expect(session.state.createdCount).toBe(1);
  });

  it("does not send when an item is invalid", async () => {
    const { session, createSubtasks } = setup();

    await shown(session);
    session.edit(keysOf(session)[0] ?? "", "title", "");
    session.accept("t1");

    expect(createSubtasks).not.toHaveBeenCalled();
    expect(session.state.isAccepting).toBe(false);
  });

  it.each(["validation", "not-found", "subtask-depth", "rate-limited", "failed"] as const)(
    "keeps the list and the edits when accept fails with %s, and allows another try",
    async (failure) => {
      const { session, createSubtasks } = setup({ createSubtasks: () => Promise.resolve({ kind: failure }) });

      await shown(session);
      session.edit(keysOf(session)[0] ?? "", "title", "My edit");
      session.accept("t1");
      await flush();

      expect(session.state.problem).toEqual({ source: "accept", failure });
      expect(session.state.result.kind === "proposals" && session.state.result.items[0]?.title).toBe("My edit");
      session.accept("t1");
      expect(createSubtasks).toHaveBeenCalledTimes(2);
    },
  );

  it("keeps the list when the create action throws", async () => {
    const { session } = setup({ createSubtasks: () => Promise.reject(new Error("down")) });

    await shown(session);
    session.accept("t1");
    await flush();

    expect(session.state.problem).toEqual({ source: "accept", failure: "failed" });
    expect(session.state.result.kind).toBe("proposals");
  });

  it("clears an accept message once the list is edited", async () => {
    const { session } = setup({ createSubtasks: () => Promise.resolve({ kind: "failed" }) });

    await shown(session);
    session.accept("t1");
    await flush();
    session.edit(keysOf(session)[0] ?? "", "title", "Changed");

    expect(session.state.problem).toBeNull();
  });

  it("ignores an accept answer after cancel and blocks decompose while accepting", async () => {
    const answer = deferred<TaskSubtasksCreateOutcome>();
    const { session, decompose } = setup({ createSubtasks: () => answer.promise });

    await shown(session);
    session.accept("t1");
    session.decompose("t1");
    expect(decompose).toHaveBeenCalledTimes(1);
    session.cancel();
    answer.resolve({ kind: "created" });
    await flush();

    expect(session.state).toBe(TaskDecomposeStates.idle);
  });
});
