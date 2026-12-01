import { describe, expect, it } from "vitest";

import { SidebarItems } from "./sidebar-items";

const hrefOf = (id: string, view?: "board" | "list") => SidebarItems.items(view).find((item) => item.id === id)?.href;

describe("SidebarItems.items", () => {
  it("lists the five items in order with their labels", () => {
    expect(SidebarItems.items().map((item) => item.label)).toEqual(["All tasks", "My tasks", "Unassigned", "Daily plan", "Members"]);
  });

  it("opens each task item with its assignee option and nothing else", () => {
    expect(hrefOf("all-tasks")).toBe("/");
    expect(hrefOf("my-tasks")).toBe("/?assignee=mine");
    expect(hrefOf("unassigned")).toBe("/?assignee=unassigned");
    expect(hrefOf("daily-plan")).toBe("/daily-plan");
    expect(hrefOf("members")).toBe("/members");
  });

  it("keeps the list view in the task items and writes nothing for the board (Q-4)", () => {
    expect(hrefOf("all-tasks", "list")).toBe("/?view=list");
    expect(hrefOf("my-tasks", "list")).toBe("/?assignee=mine&view=list");
    expect(hrefOf("unassigned", "board")).toBe("/?assignee=unassigned");
    expect(hrefOf("daily-plan", "list")).toBe("/daily-plan");
    expect(hrefOf("members", "list")).toBe("/members");
  });
});

describe("SidebarItems.current", () => {
  const at = (pathname: string, query = "") => SidebarItems.current(pathname, new URLSearchParams(query));

  it("marks All tasks on the list without an assignee, whatever the other options are", () => {
    expect(at("/")).toBe("all-tasks");
    expect(at("/", "status=done&search=bug&page=3&sortKey=priority")).toBe("all-tasks");
  });

  it("marks My tasks and Unassigned by their assignee option", () => {
    expect(at("/", "assignee=mine")).toBe("my-tasks");
    expect(at("/", "assignee=unassigned&status=todo")).toBe("unassigned");
  });

  it("marks no item for a member picked by name", () => {
    expect(at("/", "assignee=0b9d1f3e-6a0c-4d8e-9a53-2f1f0c1d7a11")).toBeUndefined();
  });

  it("treats an invalid assignee as the default, silently", () => {
    expect(at("/", "assignee=nonsense")).toBe("all-tasks");
  });

  it("marks Members on the member list, with its options", () => {
    expect(at("/members")).toBe("members");
    expect(at("/members", "search=an&page=2")).toBe("members");
  });

  it("marks Daily plan on its page, also with the task modal open", () => {
    expect(at("/daily-plan")).toBe("daily-plan");
    expect(at("/daily-plan", "task=0b9d1f3e-6a0c-4d8e-9a53-2f1f0c1d7a11")).toBe("daily-plan");
  });

  it("marks nothing on a task page", () => {
    expect(at("/tasks/0b9d1f3e-6a0c-4d8e-9a53-2f1f0c1d7a11")).toBeUndefined();
  });
});

describe("SidebarItems.breadcrumb", () => {
  const crumb = (pathname: string, query = "") => SidebarItems.breadcrumb(pathname, new URLSearchParams(query));

  it("names the tasks, whatever other options are chosen", () => {
    expect(crumb("/")).toBe("Tasks");
    expect(crumb("/", "status=done&period=all")).toBe("Tasks");
  });

  it("names the assignee items and the member list", () => {
    expect(crumb("/", "assignee=mine")).toBe("My tasks");
    expect(crumb("/", "assignee=unassigned")).toBe("Unassigned");
    expect(crumb("/members")).toBe("Members");
    expect(crumb("/daily-plan")).toBe("Daily plan");
  });

  it("falls back to Tasks for a member picked by name and for a task page", () => {
    expect(crumb("/", "assignee=0b9d1f3e-6a0c-4d8e-9a53-2f1f0c1d7a11")).toBe("Tasks");
    expect(crumb("/tasks/0b9d1f3e-6a0c-4d8e-9a53-2f1f0c1d7a11")).toBe("Tasks");
  });
});
