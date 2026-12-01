import type { Container } from "inversify";

import { memberCreateInputSchema, taskCreateInputSchema, taskPrioritySchema, taskStatusSchema } from "@packages/contract";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { CONFIG_SOURCE_TOKEN } from "../config/config.tokens";
import { createContainer } from "../container";
import { DbAdapter } from "../db/db.adapter";
import { MembersService } from "../modules/members";
import { MemberNameMatcher } from "../modules/members/member-name.matcher";
import { TasksService } from "../modules/tasks";
import { CLOCK_TOKEN } from "../shared/clock/clock.tokens";
import { SEED_CLOCK_STEP_MS, SEED_MEMBER_NAMES, SEED_TASKS, seedClockStart } from "./seed.constants";
import { seedModule } from "./seed.module";
import { SeedService } from "./seed.service";
import { SteppingClock } from "./stepping-clock";

const FIRST_MOMENT = new Date("2026-01-01T00:00:00.000Z");

describe("SeedService", () => {
  let directory: string;
  let container: Container;

  beforeEach(async () => {
    directory = mkdtempSync(join(tmpdir(), "devlog-seed-test-"));
    container = createContainer();
    container.load(seedModule);
    container.rebind(CONFIG_SOURCE_TOKEN).toConstantValue({
      OPENAI_API_KEY: "test",
      API_HOST: "127.0.0.1",
      API_PORT: "4000",
      DATABASE_PATH: join(directory, "test.db"),
    });
    container.rebind(CLOCK_TOKEN).toConstantValue(new SteppingClock(FIRST_MOMENT, SEED_CLOCK_STEP_MS));
    await container.get(DbAdapter).migrate();
  });

  afterEach(() => {
    container.get(DbAdapter).close();
    rmSync(directory, { recursive: true, force: true });
  });

  it("seeds an empty database with members, tasks, subtasks and distinct creation times", async () => {
    const result = await container.get(SeedService).run();

    expect(result).toEqual({
      memberCount: SEED_MEMBER_NAMES.length,
      taskCount: SEED_TASKS.length,
      subtaskCount: SEED_TASKS.flatMap(({ subtasks = [] }) => subtasks).length,
    });

    const page = await container.get(TasksService).list({ page: 1, perPage: 100, sortKey: "createdAt", sortOrder: "asc" });

    expect(page.meta.itemCount).toBe(SEED_TASKS.length);
    expect(new Set(page.data.map((task) => task.createdAt)).size).toBe(SEED_TASKS.length);
    expect(page.data.filter((task) => task.subtaskCount > 0).length).toBeGreaterThanOrEqual(3);
    expect(page.data.filter((task) => task.status === "blocked").length).toBeGreaterThanOrEqual(1);
    expect(page.data.some((task) => task.estimateMinutes === 750)).toBe(true);
    expect(page.data.some((task) => task.estimateMinutes === null)).toBe(true);
  });

  it("ends the seeded history at the moment of the run, within the last 10 days, in write order", async () => {
    const now = new Date("2026-06-15T12:00:00.000Z");
    container.rebind(CLOCK_TOKEN).toConstantValue(new SteppingClock(seedClockStart(now), SEED_CLOCK_STEP_MS));

    await container.get(SeedService).run();

    const tasksService = container.get(TasksService);
    const listInput = { page: 1, perPage: 100, sortKey: "createdAt", sortOrder: "asc" } as const;
    const members = await container.get(MembersService).list({ ...listInput, sortKey: "name" });
    const tasks = await tasksService.list(listInput);
    const subtaskPages = await Promise.all(
      tasks.data
        .filter((task) => task.subtaskCount > 0)
        .map((task) => tasksService.list({ ...listInput, parentId: task.id })),
    );
    const subtasks = subtaskPages.flatMap((page) => page.data);
    const all = [...members.data, ...tasks.data, ...subtasks];
    const times = all.map(({ createdAt }) => new Date(createdAt).getTime());

    expect(Math.max(...times)).toBeLessThanOrEqual(now.getTime());
    expect(Math.min(...times)).toBeGreaterThanOrEqual(now.getTime() - 10 * 24 * 60 * 60 * 1000);
    expect(new Set(times).size).toBe(times.length);
    expect(tasks.data.map(({ createdAt }) => createdAt)).toEqual(tasks.data.map(({ createdAt }) => createdAt).sort());
  });

  it("writes nothing when a member already exists", async () => {
    await container.get(MembersService).create({ name: "Existing Person", confirmSimilar: false });

    expect(await container.get(SeedService).run()).toBeUndefined();

    const members = await container.get(MembersService).list({ page: 1, perPage: 100, sortKey: "name", sortOrder: "asc" });

    expect(members.meta.itemCount).toBe(1);
  });

  it("writes nothing when a task already exists", async () => {
    await container.get(TasksService).create({ title: "Existing task", status: "todo", priority: "low" });

    expect(await container.get(SeedService).run()).toBeUndefined();

    const page = await container.get(TasksService).list({ page: 1, perPage: 100, sortKey: "createdAt", sortOrder: "desc" });

    expect(page.meta.itemCount).toBe(1);
  });

  it("does not seed twice", async () => {
    await container.get(SeedService).run();

    expect(await container.get(SeedService).run()).toBeUndefined();
  });
});

describe("seed data", () => {
  it("passes the member input schema, with no two similar names", () => {
    const matcher = new MemberNameMatcher();
    const names = SEED_MEMBER_NAMES.map((name) => matcher.normalize(memberCreateInputSchema.parse({ name }).name));

    names.forEach((name, index) => {
      const others = names.filter((_, otherIndex) => otherIndex !== index);

      expect(matcher.findSimilar(name, others.map((other) => ({ id: other, name: other, createdAt: "" })))).toEqual([]);
    });
  });

  it("passes the task input schema and names only seeded members", () => {
    for (const { subtasks = [], ...task } of SEED_TASKS) {
      for (const { assignee, ...fields } of [task, ...subtasks]) {
        expect(() => taskCreateInputSchema.parse(fields)).not.toThrow();
        if (assignee !== undefined) expect(SEED_MEMBER_NAMES).toContain(assignee);
      }
    }
  });

  it("has blocked tasks, one of them a subtask, and estimates on some tasks and a subtask but not all", () => {
    const subtasks = SEED_TASKS.flatMap(({ subtasks: own = [] }) => own);
    const all = [...SEED_TASKS, ...subtasks];

    expect(SEED_TASKS.filter(({ status }) => status === "blocked").length).toBeGreaterThanOrEqual(1);
    expect(subtasks.filter(({ status }) => status === "blocked").length).toBeGreaterThanOrEqual(1);
    expect(all.filter(({ status }) => status === "blocked").length).toBeGreaterThanOrEqual(2);
    expect(SEED_TASKS.some(({ estimateMinutes }) => estimateMinutes !== undefined)).toBe(true);
    expect(subtasks.some(({ estimateMinutes }) => estimateMinutes !== undefined)).toBe(true);
    expect(all.some(({ estimateMinutes }) => estimateMinutes === undefined)).toBe(true);
  });

  it("covers every status and priority, with unassigned and multi-line tasks", () => {
    const topLevel = SEED_TASKS;

    expect(new Set(topLevel.map(({ status }) => status))).toEqual(new Set(taskStatusSchema.options));
    expect(new Set(topLevel.map(({ priority }) => priority))).toEqual(new Set(taskPrioritySchema.options));
    expect(topLevel.some(({ assignee }) => assignee === undefined)).toBe(true);
    expect(topLevel.some(({ description }) => description?.includes("\n"))).toBe(true);
  });
});
