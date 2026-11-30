import { describe, expect, it } from "vitest";

import { TaskModalFocus } from "./task-modal-focus";

const row = { isConnected: true, name: "row" };
const goneRow = { isConnected: false, name: "gone row" };
const heading = { isConnected: true, name: "heading" };

describe("TaskModalFocus.target", () => {
  it("returns to the row the modal was opened from", () => {
    expect(TaskModalFocus.target(row, heading)).toBe(row);
  });

  it("goes to the heading when the modal was opened from an address", () => {
    expect(TaskModalFocus.target(null, heading)).toBe(heading);
  });

  it("goes to the heading when the row left the page (a deleted task)", () => {
    expect(TaskModalFocus.target(goneRow, heading)).toBe(heading);
  });

  it("has no target when there is neither", () => {
    expect(TaskModalFocus.target(null, null)).toBeNull();
  });
});
