import { describe, expect, it } from "vitest";

import { TaskCardFocus } from "./task-card-focus";

describe("TaskCardFocus.decide", () => {
  it("leaves focus alone when the user is somewhere else", () => {
    expect(TaskCardFocus.decide(false, true, true)).toBe("none");
  });

  it("takes focus to the card's menu button in its new column", () => {
    expect(TaskCardFocus.decide(true, true, true)).toBe("menu-button");
  });

  it("takes focus to the old column's heading when the card left the board", () => {
    expect(TaskCardFocus.decide(true, false, true)).toBe("heading");
  });

  it("does nothing when neither is on the page", () => {
    expect(TaskCardFocus.decide(true, false, false)).toBe("none");
  });
});
