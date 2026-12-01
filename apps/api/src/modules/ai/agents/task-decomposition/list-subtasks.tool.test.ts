import { describe, expect, it } from "vitest";

import {
  LIST_SUBTASKS_DESCRIPTION_PREVIEW_LENGTH,
  LIST_SUBTASKS_REPEAT_MESSAGE,
  LIST_SUBTASKS_RESULT_BUDGET,
  LIST_SUBTASKS_TOOL_NAME,
} from "./constants";
import { createListSubtasksTool } from "./list-subtasks.tool";

const SUBTASKS = [
  { title: "Write it", description: "Draft", status: "todo", id: "secret-id", assignee: { id: "m", name: "Anna" } },
  { title: "Review it", description: "", status: "done", id: "secret-id-2", assignee: null },
] as const;

describe("createListSubtasksTool", () => {
  it("is named list_subtasks and takes no arguments", () => {
    const tool = createListSubtasksTool([]);

    expect(tool.name).toBe(LIST_SUBTASKS_TOOL_NAME);
    expect(tool.parameters.safeParse({}).success).toBe(true);
  });

  it("returns only title, description and status of the subtasks it was given", async () => {
    const tool = createListSubtasksTool(SUBTASKS);

    expect(await tool.run({})).toEqual({
      subtasks: [
        { title: "Write it", description: "Draft", status: "todo" },
        { title: "Review it", description: "", status: "done" },
      ],
    });
  });

  it("drops every argument the model sends, so none can widen what it reads (AC-BE-07)", () => {
    const parsed = createListSubtasksTool(SUBTASKS).parameters.parse({ taskId: "another-task", parentId: "x", all: true });

    expect(parsed).toEqual({});
  });

  it("answers with an empty list for a task without subtasks", async () => {
    expect(await createListSubtasksTool([]).run({})).toEqual({ subtasks: [] });
  });
});

describe("createListSubtasksTool: size and repeats", () => {
  const big = (index: number) => ({ title: `Subtask ${index} ${"t".repeat(190)}`, description: "d".repeat(5000), status: "todo" as const });

  it("cuts each description to the preview and keeps the title whole", async () => {
    const result = await createListSubtasksTool([{ title: "T", description: "x".repeat(400), status: "todo" }]).run({}) as {
      subtasks: { description: string }[];
      truncated?: boolean;
    };

    expect(result.subtasks[0]?.description).toHaveLength(LIST_SUBTASKS_DESCRIPTION_PREVIEW_LENGTH);
    expect(result.truncated).toBe(true);
  });

  it("does not mark a short list as truncated", async () => {
    const result = await createListSubtasksTool(SUBTASKS).run({});

    expect(result).not.toHaveProperty("truncated");
  });

  it("keeps 100 subtasks of the maximum size under the budget and says it was cut", async () => {
    const subtasks = Array.from({ length: 100 }, (_, index) => big(index));

    const result = await createListSubtasksTool(subtasks).run({}) as {
      subtasks: { title: string; description?: string }[];
      truncated: boolean;
    };

    expect(JSON.stringify(result).length).toBeLessThanOrEqual(LIST_SUBTASKS_RESULT_BUDGET);
    expect(result.truncated).toBe(true);
    expect(result.subtasks.length).toBeGreaterThan(0);
    expect(result.subtasks[0]?.title).toBe(subtasks[0]?.title);
  });

  it("drops descriptions before whole subtasks", async () => {
    const subtasks = Array.from({ length: 100 }, (_, index) => ({ title: `S${index}`, description: "d".repeat(5000), status: "todo" as const }));

    const result = await createListSubtasksTool(subtasks).run({}) as {
      subtasks: { description?: string }[];
      truncated: boolean;
    };

    expect(result.subtasks).toHaveLength(100);
    expect(result.subtasks.every((subtask) => subtask.description === undefined)).toBe(true);
    expect(result.truncated).toBe(true);
  });

  it("returns the list on the first call only; later calls get the fixed text without data", async () => {
    const tool = createListSubtasksTool(SUBTASKS);

    const first = await tool.run({});
    const second = await tool.run({});
    const third = await tool.run({});

    expect(first).toHaveProperty("subtasks");
    expect(second).toBe(LIST_SUBTASKS_REPEAT_MESSAGE);
    expect(third).toBe(LIST_SUBTASKS_REPEAT_MESSAGE);
  });

  it("starts again with a new tool (a new run)", async () => {
    await createListSubtasksTool(SUBTASKS).run({});

    expect(await createListSubtasksTool(SUBTASKS).run({})).toHaveProperty("subtasks");
  });
});
