import { TASK_MAX_DESCRIPTION_LENGTH, TASK_MAX_TITLE_LENGTH } from "@packages/contract";
import { describe, expect, it } from "vitest";

import { TASK_HINTS } from "../config/task.labels";
import { TaskFieldHints } from "./task-field-hints";

const check = (title: string, description = "") => TaskFieldHints.check({ title, description });

describe("TaskFieldHints.check", () => {
  it("asks for a title when it is empty or only spaces", () => {
    expect(check("").title).toBe(TASK_HINTS.titleEmpty);
    expect(check("   \t ").title).toBe(TASK_HINTS.titleEmpty);
  });

  it("accepts a title of exactly the limit and refuses one over it", () => {
    expect(check("a".repeat(TASK_MAX_TITLE_LENGTH))).toEqual({});
    expect(check("a".repeat(TASK_MAX_TITLE_LENGTH + 1)).title).toBe(TASK_HINTS.titleTooLong);
  });

  it("counts a title by what is left after trimming", () => {
    expect(check(` ${"a".repeat(TASK_MAX_TITLE_LENGTH)} `)).toEqual({});
  });

  it("counts characters as the contract does (an emoji is one), so exactly the limit is accepted", () => {
    const text = "Привіт ".repeat(10) + "😀".repeat(5);
    const exact = text + "я".repeat(TASK_MAX_DESCRIPTION_LENGTH - [...text].length);

    expect([...exact]).toHaveLength(TASK_MAX_DESCRIPTION_LENGTH);
    expect(check("t", exact)).toEqual({});
    expect(check("t", `${exact}я`).description).toBe(TASK_HINTS.descriptionTooLong);
  });

  it("names both fields when both are wrong", () => {
    const hints = check("", "a".repeat(TASK_MAX_DESCRIPTION_LENGTH + 1));

    expect(hints).toEqual({ title: TASK_HINTS.titleEmpty, description: TASK_HINTS.descriptionTooLong });
    expect(TaskFieldHints.isValid(hints)).toBe(false);
    expect(TaskFieldHints.isValid({})).toBe(true);
  });
});
