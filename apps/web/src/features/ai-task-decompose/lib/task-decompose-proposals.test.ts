import { describe, expect, it } from "vitest";

import { TaskDecomposeItems } from "./task-decompose-proposals";

const item = (key: string, title = "Write the tests", description = "Cover the cases.") => ({ key, title, description });

describe("TaskDecomposeItems", () => {
  it("gives every proposal its own stable key, in the order received", () => {
    let count = 0;
    const items = TaskDecomposeItems.fromProposals(
      [
        { title: "A", description: "a" },
        { title: "B", description: "b" },
      ],
      () => `k${++count}`,
    );

    expect(items).toEqual([item("k1", "A", "a"), item("k2", "B", "b")]);
  });

  it("keeps the other keys when one item is removed or edited", () => {
    const items = [item("k1"), item("k2"), item("k3")];
    const removed = TaskDecomposeItems.remove(items, "k2");
    const edited = TaskDecomposeItems.edit(removed, "k3", "title", "New");

    expect(removed.map((entry) => entry.key)).toEqual(["k1", "k3"]);
    expect(edited[1]).toEqual(item("k3", "New"));
  });

  it("flags an empty or blank title, a title over 200 and a description over 5000", () => {
    expect(TaskDecomposeItems.errors(item("k", "")).title).toBeDefined();
    expect(TaskDecomposeItems.errors(item("k", "   ")).title).toBeDefined();
    expect(TaskDecomposeItems.errors(item("k", "a".repeat(201))).title).toBeDefined();
    expect(TaskDecomposeItems.errors(item("k", "ok", "d".repeat(5001))).description).toBeDefined();
  });

  it("accepts boundary lengths and an empty description", () => {
    expect(TaskDecomposeItems.errors(item("k", "a".repeat(200), "d".repeat(5000)))).toEqual({});
    expect(TaskDecomposeItems.errors(item("k", "ok", ""))).toEqual({});
  });

  it("allows accept only with at least one item and no error", () => {
    expect(TaskDecomposeItems.canAccept([])).toBe(false);
    expect(TaskDecomposeItems.canAccept([item("a"), item("b", "")])).toBe(false);
    expect(TaskDecomposeItems.canAccept([item("a")])).toBe(true);
  });

  it("builds the payload from the edited items in list order, titles trimmed", () => {
    expect(TaskDecomposeItems.payload([item("a", "  First  ", "one"), item("b", "Second", "")])).toEqual([
      { title: "First", description: "one" },
      { title: "Second", description: "" },
    ]);
    expect(TaskDecomposeItems.payload([item("a", "")])).toBeUndefined();
  });

  it("words the accept button by count and names the remove button by title", () => {
    expect(TaskDecomposeItems.acceptLabel(1)).toBe("Create 1 subtask");
    expect(TaskDecomposeItems.acceptLabel(3)).toBe("Create 3 subtasks");
    expect(TaskDecomposeItems.removeLabel(item("a", "Write docs"))).toBe("Remove Write docs");
    expect(TaskDecomposeItems.removeLabel(item("a", "  "))).toBe("Remove untitled proposal");
  });
});
