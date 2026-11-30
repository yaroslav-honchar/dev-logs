import { describe, expect, it } from "vitest";

import { TaskModalAddress } from "./task-modal-address";

const ID = "0b9d1f3e-6a0c-4d8e-9a53-2f1f0c1d7a11";
const OTHER = "6f1c1c2a-3b9e-4f55-8a52-1d2c3b4a5f60";

describe("TaskModalAddress.read", () => {
  it("is closed without the parameter", () => {
    expect(TaskModalAddress.read(new URLSearchParams("status=done"))).toEqual({ kind: "closed" });
  });

  it("opens the task with a valid id", () => {
    expect(TaskModalAddress.read(new URLSearchParams(`status=done&task=${ID}`))).toEqual({ kind: "open", id: ID });
  });

  it.each(["", "abc", "123", `${ID}x`, "../tasks", "<script>"])("is invalid for %j", (value) => {
    expect(TaskModalAddress.read(new URLSearchParams({ task: value }))).toEqual({ kind: "invalid" });
  });

  it("reads the first of a repeated parameter", () => {
    expect(TaskModalAddress.read(new URLSearchParams(`task=${ID}&task=${OTHER}`))).toEqual({ kind: "open", id: ID });
  });
});

describe("TaskModalAddress.href", () => {
  it("adds the id and keeps the view's options", () => {
    expect(TaskModalAddress.href("/", new URLSearchParams("status=done&period=7"), ID)).toBe(`/?status=done&period=7&task=${ID}`);
  });

  it("opens the address with only the id", () => {
    expect(TaskModalAddress.href("/", new URLSearchParams(), ID)).toBe(`/?task=${ID}`);
  });

  it("replaces the open task", () => {
    expect(TaskModalAddress.href("/", new URLSearchParams(`task=${ID}&search=a`), OTHER)).toBe(`/?task=${OTHER}&search=a`);
  });

  it("closes: the id leaves, the options stay", () => {
    expect(TaskModalAddress.href("/", new URLSearchParams(`status=done&task=${ID}`), null)).toBe("/?status=done");
  });

  it("closes to the bare path when nothing else is left", () => {
    expect(TaskModalAddress.href("/", new URLSearchParams(`task=${ID}`), null)).toBe("/");
  });

  it("does not change the params it is given", () => {
    const params = new URLSearchParams("a=1");

    TaskModalAddress.href("/", params, ID);
    expect(params.toString()).toBe("a=1");
  });
});
