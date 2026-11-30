import { describe, expect, it } from "vitest";

import { TasksPageTitle } from "./tasks-page-title";

describe("TasksPageTitle", () => {
  it.each([
    [undefined, "Tasks"],
    ["mine", "My tasks"],
    ["unassigned", "Unassigned"],
    ["0b9d1f3e-6a0c-4d8e-9a53-2f1f0c1d7a11", "Tasks"],
  ])("titles the assignee option %j as %j", (assignee, title) => {
    expect(TasksPageTitle.of({ assignee })).toBe(title);
  });
});
