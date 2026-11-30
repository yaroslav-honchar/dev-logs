import type { MouseEvent } from "react";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useTaskLevelHintStore, useTaskModalOpenerStore } from "../model";
import { TaskModalNavigation } from "./task-modal-navigation";

type FakeWindow = {
  history: {
    state: unknown;
    pushState: ReturnType<typeof vi.fn>;
    replaceState: ReturnType<typeof vi.fn>;
    go: ReturnType<typeof vi.fn>;
  };
  location: { search: string };
  addEventListener: ReturnType<typeof vi.fn>;
};

let fake: FakeWindow;

const stubWindow = (search: string, state: unknown) => {
  fake = {
    history: { state, pushState: vi.fn(), replaceState: vi.fn(), go: vi.fn() },
    location: { search },
    addEventListener: vi.fn(),
  };
  vi.stubGlobal("window", fake);
};

const click = (overrides: Partial<Record<"metaKey" | "ctrlKey" | "shiftKey" | "altKey" | "defaultPrevented" | "button", unknown>> = {}) => {
  const currentTarget = { name: "row" };
  const event = { button: 0, defaultPrevented: false, preventDefault: vi.fn(), currentTarget, ...overrides };

  return { event: event as unknown as MouseEvent<HTMLElement>, preventDefault: event.preventDefault, currentTarget };
};

// The browser tells it has gone back: the guard of the second close lets go.
const firePopstate = () => {
  const [, listener] = fake.addEventListener.mock.calls[0] as [string, () => void];

  listener();
};

beforeEach(() => {
  useTaskModalOpenerStore.setState({ opener: null });
  useTaskLevelHintStore.setState({ hint: null });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("TaskModalNavigation.handleClick", () => {
  it.each(["metaKey", "ctrlKey", "shiftKey", "altKey"] as const)("leaves a click with %s to the browser", (key) => {
    stubWindow("", null);
    const { event, preventDefault } = click({ [key]: true });

    TaskModalNavigation.handleClick(event, "/?task=a", { id: "a", isSubtask: true });

    expect(preventDefault).not.toHaveBeenCalled();
    expect(fake.history.pushState).not.toHaveBeenCalled();
    expect(useTaskLevelHintStore.getState().hint).toBeNull();
  });

  it("leaves a middle click and an already handled click to the browser", () => {
    stubWindow("", null);

    for (const overrides of [{ button: 1 }, { defaultPrevented: true }]) {
      TaskModalNavigation.handleClick(click(overrides).event, "/?task=a");
    }

    expect(fake.history.pushState).not.toHaveBeenCalled();
  });

  it("opens in place from a closed view: remembers the opener and the level, pushes depth 1", () => {
    stubWindow("?page=2", null);
    const { event, currentTarget, preventDefault } = click();

    TaskModalNavigation.handleClick(event, "/?page=2&task=a", { id: "a", isSubtask: true });

    expect(preventDefault).toHaveBeenCalled();
    expect(useTaskModalOpenerStore.getState().opener).toBe(currentTarget);
    expect(useTaskLevelHintStore.getState().hint).toEqual({ id: "a", isSubtask: true });
    expect(fake.history.pushState).toHaveBeenCalledWith({ taskModalDepth: 1 }, "", "/?page=2&task=a");
  });

  it("keeps the first opener when a modal is already open", () => {
    stubWindow("?task=a", { taskModalDepth: 1 });

    TaskModalNavigation.handleClick(click().event, "/?task=b");

    expect(useTaskModalOpenerStore.getState().opener).toBeNull();
    expect(fake.history.pushState).toHaveBeenCalledWith({ taskModalDepth: 2 }, "", "/?task=b");
  });
});

describe("TaskModalNavigation.close", () => {
  it("goes back by the depth when entries were pushed", () => {
    stubWindow("?task=a", { taskModalDepth: 2 });

    TaskModalNavigation.close("/");

    expect(fake.history.go).toHaveBeenCalledWith(-2);
    expect(fake.history.replaceState).not.toHaveBeenCalled();
    firePopstate();
  });

  it("replaces the address when the chain began at the address", () => {
    stubWindow("?task=a", null);

    TaskModalNavigation.close("/");

    expect(fake.history.replaceState).toHaveBeenCalledWith(null, "", "/");
    expect(fake.history.go).not.toHaveBeenCalled();
  });

  it("ignores a second close until the browser has gone back, so it never leaves the page", () => {
    stubWindow("?task=a", { taskModalDepth: 1 });

    TaskModalNavigation.close("/");
    TaskModalNavigation.close("/");

    expect(fake.history.go).toHaveBeenCalledTimes(1);

    firePopstate();
    stubWindow("?task=b", { taskModalDepth: 1 });
    TaskModalNavigation.close("/");

    expect(fake.history.go).toHaveBeenCalledTimes(1);
    firePopstate();
  });
});

describe("TaskModalNavigation.replace", () => {
  it("shows another task at the same depth", () => {
    stubWindow("?task=a", { __NA: true, taskModalDepth: 2 });

    TaskModalNavigation.replace("/?task=p");

    expect(fake.history.replaceState).toHaveBeenCalledWith({ taskModalDepth: 2 }, "", "/?task=p");
  });
});
