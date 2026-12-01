import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { TaskDrafts } from "../lib";
import { TaskForm } from "./task-form";
import { type TaskImproveFillerProps, TaskImproveSlotProvider } from "./task-improve-slot";

const Stub = ({ title, description, children }: TaskImproveFillerProps) => {
  return children({
    action: createElement("button", { type: "button" }, `IMPROVE-ACTION ${title}|${description}`),
    proposal: createElement("p", null, "IMPROVE-PROPOSAL"),
  });
};

const form = () => {
  return createElement(TaskForm, {
    initial: { ...TaskDrafts.empty(), title: "My title", description: "My text" },
    submitLabel: "Save",
    pendingLabel: "Saving…",
    isPending: false,
    onSubmit: () => undefined,
    onCancel: () => undefined,
    renderAssignee: () => null,
  });
};

describe("TaskForm improve slot", () => {
  it("shows the action, given the text now in the fields, when a layer filled the slot", () => {
    const filled = createElement(TaskImproveSlotProvider, { improve: Stub, children: form() });
    const html = renderToStaticMarkup(filled);

    expect(html).toContain("IMPROVE-ACTION My title|My text");
  });

  it("puts the action in the title's row and the proposal after the description", () => {
    const html = renderToStaticMarkup(createElement(TaskImproveSlotProvider, { improve: Stub, children: form() }));
    const action = html.indexOf("IMPROVE-ACTION");

    expect(html.indexOf(">Title<")).toBeLessThan(action);
    expect(action).toBeLessThan(html.indexOf("<textarea"));
    expect(html.indexOf("<textarea")).toBeLessThan(html.indexOf("IMPROVE-PROPOSAL"));
  });

  it("shows nothing of it when the slot is empty", () => {
    expect(renderToStaticMarkup(form())).not.toContain("IMPROVE-ACTION");
  });
});
