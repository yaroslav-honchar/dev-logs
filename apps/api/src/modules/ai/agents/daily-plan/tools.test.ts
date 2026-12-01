import type { Task } from "@packages/contract";

import { describe, expect, it } from "vitest";

import {
  DAILY_PLAN_RESULT_BUDGET,
  GET_TASK_LIMIT_MESSAGE,
  GET_TASK_MAX_READS,
  GET_TASK_REPEAT_MESSAGE,
  GET_TASK_UNAVAILABLE_MESSAGE,
  LIST_TASKS_DESCRIPTION_PREVIEW_LENGTH,
  LIST_TASKS_PAGE_SIZE,
  listTasksRepeatMessage,
} from "./constants";
import { createGetTaskTool } from "./get-task.tool";
import { createListTasksTool } from "./list-tasks.tool";
import { computeSignals } from "./signals";

const NOW = new Date("2026-03-11T12:00:00.000Z");
const id = (n: number) => `0198f2f0-4b5a-7c3e-8f10-${String(n).padStart(12, "0")}`;

const task = (n: number, overrides: Partial<Task> = {}): Task => ({
  id: id(n),
  title: `Title ${n}`,
  description: `Description ${n}`,
  status: "todo",
  priority: "medium",
  estimateMinutes: null,
  parent: null,
  assignee: null,
  subtaskCount: 0,
  subtaskDoneCount: 0,
  createdAt: "2026-03-01T12:00:00.000Z",
  updatedAt: "2026-03-08T12:00:00.000Z",
  ...overrides,
});

const tasks = Array.from({ length: 45 }, (_, index) => task(index + 1));

interface ListResult {
  page: number;
  tasks: { id: string; description?: string }[];
  hasMore: boolean;
  truncated?: boolean;
}
const list = async (set: readonly Task[], args: object) => {
  const tool = createListTasksTool(set, NOW);
  return (await tool.run(tool.parameters.parse(args))) as ListResult;
};

describe("list_tasks (AC-BE-07, AC-BE-08)", () => {
  it("serves pages of at most 20: 20, 20, 5, then an empty page, each task once, in the given order", async () => {
    const pages = [
      await list(tasks, { page: 1 }),
      await list(tasks, { page: 2 }),
      await list(tasks, { page: 3 }),
      await list(tasks, { page: 4 }),
    ];

    expect(pages.map((page) => page.tasks.length)).toEqual([20, 20, 5, 0]);
    expect(pages.map((page) => page.hasMore)).toEqual([true, true, false, false]);

    const listedIds = pages.flatMap((page) => page.tasks.map((entry) => entry.id));

    expect(listedIds).toEqual(tasks.map((entry) => entry.id));
  });

  it("serves a page once per run: page 1 asked 8 times returns data once, the repeats a fixed text", async () => {
    const tool = createListTasksTool(tasks, NOW);

    const answers = await Promise.all(Array.from({ length: 8 }, () => tool.run({ page: 1 })));

    expect(answers.filter((answer) => typeof answer === "object")).toHaveLength(1);
    expect(answers.slice(1)).toEqual(Array.from({ length: 7 }, () => listTasksRepeatMessage(1)));
    expect(await tool.run({ page: 2 })).toHaveProperty("tasks");
  });

  it("starts at page 1 when no page is given and refuses a page below 1 or a fraction", () => {
    const tool = createListTasksTool(tasks, NOW);

    expect(tool.parameters.parse({}).page).toBe(1);
    for (const page of [0, -1, 1.5, "2"]) expect(tool.parameters.safeParse({ page }).success).toBe(false);
  });

  it("drops every argument but the page, so a member, a status, a search or a page size cannot change the set", async () => {
    const plain = await list(tasks, { page: 1 });
    const crafted = await list(tasks, { page: 1, assigneeId: id(99), status: "done", search: "x", perPage: 500, pageSize: 500 });

    expect(crafted).toEqual(plain);
    expect(crafted.tasks).toHaveLength(LIST_TASKS_PAGE_SIZE);
  });

  it("gives each task its id, title, a description preview and the same signals as the detail tool", async () => {
    const [entry] = (await list(tasks, { page: 1 })).tasks;
    const detail = (await createGetTaskTool(tasks, NOW).run({ taskId: id(1) })) as { task: object };

    expect(entry).toMatchObject({ id: id(1), title: "Title 1", description: "Description 1", ...computeSignals(task(1), NOW) });
    expect(detail.task).toMatchObject(computeSignals(task(1), NOW));
  });

  it("cuts a long description to a preview", async () => {
    const [entry] = (await list([task(1, { description: "я".repeat(5000) })], { page: 1 })).tasks;

    expect(Array.from(entry?.description ?? "")).toHaveLength(LIST_TASKS_DESCRIPTION_PREVIEW_LENGTH);
  });

  it("stays under the result budget for a page of the largest titles and descriptions, keeping every task", async () => {
    const big = Array.from({ length: 20 }, (_, index) => task(index + 1, { title: "\u0001".repeat(200), description: "\u0001".repeat(5000) }));

    const result = await list(big, { page: 1 });

    expect(result.tasks).toHaveLength(20);
    expect(JSON.stringify(result).length).toBeLessThanOrEqual(DAILY_PLAN_RESULT_BUDGET);
    expect(result.truncated).toBe(true);
    expect(result.tasks[0]).not.toHaveProperty("description");
  });
});

describe("get_task (AC-BE-09, Q-6)", () => {
  const run = (taskId: string, set: readonly Task[] = tasks) => createGetTaskTool(set, NOW).run({ taskId });

  it("returns the title, the full description, the signals and the parent's title", async () => {
    const subtask = task(1, { description: "Full text", parent: { id: id(50), title: "The parent" }, estimateMinutes: 30 });

    expect(await run(id(1), [subtask])).toEqual({
      task: { id: id(1), title: "Title 1", description: "Full text", parentTitle: "The parent", ...computeSignals(subtask, NOW) },
    });
  });

  it("answers the same fixed text for a task outside the considered set and for an id no task has", async () => {
    expect(await run(id(99))).toBe(GET_TASK_UNAVAILABLE_MESSAGE);
    expect(await run("nope")).toBe(GET_TASK_UNAVAILABLE_MESSAGE);
    expect(await run("")).toBe(GET_TASK_UNAVAILABLE_MESSAGE);
  });

  it("serves 10 reads and gives later ones a fixed text with no data; unavailable ids do not use a read", async () => {
    const tool = createGetTaskTool(tasks, NOW);
    await tool.run({ taskId: id(99) });

    for (let n = 1; n <= GET_TASK_MAX_READS; n += 1) expect(await tool.run({ taskId: id(n) })).toHaveProperty("task");

    expect(await tool.run({ taskId: id(11) })).toBe(GET_TASK_LIMIT_MESSAGE);
    expect(await tool.run({ taskId: id(99) })).toBe(GET_TASK_UNAVAILABLE_MESSAGE);
  });

  it("serves a task once per run: the same id asked twice returns data once and the repeat uses no read", async () => {
    const tool = createGetTaskTool(tasks, NOW);

    expect(await tool.run({ taskId: id(1) })).toHaveProperty("task");
    expect(await tool.run({ taskId: id(1) })).toBe(GET_TASK_REPEAT_MESSAGE);
    for (let n = 2; n <= GET_TASK_MAX_READS; n += 1) expect(await tool.run({ taskId: id(n) })).toHaveProperty("task");
    expect(await tool.run({ taskId: id(11) })).toBe(GET_TASK_LIMIT_MESSAGE);
  });

  it("cuts a description that would put the answer over the budget", async () => {
    const result = (await run(id(1), [task(1, { description: "\u0001".repeat(5000), title: "\u0001".repeat(200) })])) as { truncated?: boolean };

    expect(JSON.stringify(result).length).toBeLessThanOrEqual(DAILY_PLAN_RESULT_BUDGET);
    expect(result.truncated).toBe(true);
  });

  it("refuses an argument that is not a string", () => {
    expect(createGetTaskTool(tasks, NOW).parameters.safeParse({ taskId: 5 }).success).toBe(false);
  });
});
