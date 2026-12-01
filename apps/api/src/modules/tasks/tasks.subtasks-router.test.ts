import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { AI_ROUTE_PREFIX } from "../../shared/middleware/middleware.constants";
import { TestApp } from "../../shared/testing/test-app";

const UNKNOWN_ID = "01990000-0000-7000-8000-000000000000";

describe("POST /tasks/{id}/subtasks", () => {
  let app: TestApp;

  beforeEach(async () => {
    app = await TestApp.start();
  });

  afterEach(() => app.stop());

  const post = (path: string, body: unknown, address = "203.0.113.1") =>
    fetch(`${app.baseUrl}${path}`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-forwarded-for": address },
      body: JSON.stringify(body),
    });
  const createTask = async (body: object) => (await (await post("/tasks", body)).json()) as { id: string };
  const createSubtasks = (id: string, items: unknown) => post(`/tasks/${id}/subtasks`, { items });
  const listSubtasks = async (parentId: string) =>
    ((await (await fetch(`${app.baseUrl}/tasks?parentId=${parentId}`)).json()) as { data: { title: string }[] }).data;
  const item = (title: string) => ({ title, description: "" });

  it("answers 201 with the new subtasks in the order sent, filled from the parent", async () => {
    const member = (await (await post("/members", { name: "Anna" })).json()) as { id: string };
    const parent = await createTask({ title: "Parent", priority: "high", assigneeId: member.id, estimateMinutes: 30 });

    const response = await createSubtasks(parent.id, [
      { title: "  Second  ", description: "two" },
      { title: "A first by name", description: "" },
    ]);

    expect(response.status).toBe(201);
    const created = (await response.json()) as Record<string, unknown>[];

    expect(created.map((task) => task.title)).toEqual(["Second", "A first by name"]);
    expect(created.map((task) => task.description)).toEqual(["two", ""]);
    for (const task of created) {
      expect(task).toMatchObject({
        status: "todo",
        priority: "high",
        assignee: { id: member.id, name: "Anna" },
        estimateMinutes: null,
        parent: { id: parent.id, title: "Parent" },
      });
    }
    expect((await listSubtasks(parent.id)).map((task) => task.title).sort()).toEqual(["A first by name", "Second"]);
  });

  it("gives no assignee when the parent has none", async () => {
    const parent = await createTask({ title: "Parent" });

    const [subtask] = (await (await createSubtasks(parent.id, [item("One")])).json()) as { assignee: unknown }[];

    expect(subtask?.assignee).toBeNull();
  });

  it("ignores status, priority, assignee, estimate and parent sent in an item", async () => {
    const parent = await createTask({ title: "Parent", priority: "low" });
    const other = await createTask({ title: "Other" });

    const response = await createSubtasks(parent.id, [{
      ...item("One"),
      status: "done",
      priority: "high",
      assigneeId: UNKNOWN_ID,
      estimateMinutes: 5,
      parentId: other.id,
    }]);

    expect(response.status).toBe(201);
    const [subtask] = (await response.json()) as object[];

    expect(subtask).toMatchObject({
      status: "todo",
      priority: "low",
      assignee: null,
      estimateMinutes: null,
      parent: { id: parent.id },
    });
  });

  it("accepts 1 and 8 items and refuses 0 and 9 with a validation error", async () => {
    const parent = await createTask({ title: "Parent" });
    const items = (count: number) => Array.from({ length: count }, (_, index) => item(`Item ${index}`));

    expect((await createSubtasks(parent.id, items(0))).status).toBe(400);
    expect((await createSubtasks(parent.id, items(9))).status).toBe(400);
    expect(await listSubtasks(parent.id)).toEqual([]);
    expect((await createSubtasks(parent.id, items(8))).status).toBe(201);
    expect((await createSubtasks(parent.id, items(1))).status).toBe(201);
  });

  it("names the item and field of a bad item and creates nothing", async () => {
    const parent = await createTask({ title: "Parent" });

    const response = await createSubtasks(parent.id, [item("Good"), item("a".repeat(201))]);

    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({
      code: "BAD_REQUEST",
      data: { issues: [expect.objectContaining({ path: ["body", "items", 1, "title"] })] },
    });
    expect(await listSubtasks(parent.id)).toEqual([]);
  });

  it("answers 404 for an unknown parent and 409 SUBTASK_DEPTH for a subtask, creating nothing", async () => {
    const parent = await createTask({ title: "Parent" });
    const subtask = (await (await createSubtasks(parent.id, [item("Sub")])).json()) as { id: string }[];

    const unknown = await createSubtasks(UNKNOWN_ID, [item("One")]);
    const nested = await createSubtasks(subtask[0]?.id ?? "", [item("One")]);

    expect(unknown.status).toBe(404);
    expect(await unknown.json()).toMatchObject({ code: "NOT_FOUND" });
    expect(nested.status).toBe(409);
    expect(await nested.json()).toMatchObject({ code: "SUBTASK_DEPTH" });
    expect(await listSubtasks(parent.id)).toHaveLength(1);
  });

  it("counts against the general rate limit, never the AI one", async () => {
    const parent = await createTask({ title: "Parent" });
    for (let index = 0; index < 15; index += 1) await createSubtasks(parent.id, [item(`Item ${index}`)]);

    const aiRequest = await post(`${AI_ROUTE_PREFIX}/limit-probe`, {});

    expect(aiRequest.status).not.toBe(429);
  });
});
