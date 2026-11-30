import { describe, expect, it } from "vitest";

import { TaskFormat } from "./task-format";

describe("TaskFormat", () => {
  it("prints a date in UTC by default, the same on every server", () => {
    expect(TaskFormat.date("2026-11-30T23:30:00.000Z")).toBe("30 Nov 2026");
  });

  it("prints the day of the given time zone, which can differ from the UTC day", () => {
    expect(TaskFormat.date("2026-11-30T23:30:00.000Z", "Europe/Kyiv")).toBe("1 Dec 2026");
    expect(TaskFormat.date("2026-12-01T01:30:00.000Z", "America/New_York")).toBe("30 Nov 2026");
  });

  it("prints the day of the zone the process runs in", () => {
    const iso = "2026-11-30T12:00:00.000Z";

    expect(TaskFormat.localDate(iso)).toBe(
      TaskFormat.date(iso, Intl.DateTimeFormat().resolvedOptions().timeZone),
    );
  });

  it("prints the date and the time in UTC by default", () => {
    expect(TaskFormat.dateTime("2026-11-30T23:30:00.000Z")).toBe("30 Nov 2026, 23:30");
  });

  it("prints the date and the time of the given time zone", () => {
    expect(TaskFormat.dateTime("2026-11-30T23:30:00.000Z", "Europe/Kyiv")).toBe("1 Dec 2026, 01:30");
  });

  it("prints the date and the time of the zone the process runs in", () => {
    const iso = "2026-11-30T12:34:00.000Z";

    expect(TaskFormat.localDateTime(iso)).toBe(
      TaskFormat.dateTime(iso, Intl.DateTimeFormat().resolvedOptions().timeZone),
    );
  });

  it("tells two saves a minute apart by their time", () => {
    expect(TaskFormat.dateTime("2026-11-30T10:00:00.000Z")).not.toBe(TaskFormat.dateTime("2026-11-30T10:01:00.000Z"));
  });

  it("writes the progress as done of all and says it in words", () => {
    expect(TaskFormat.subtaskProgress({ subtaskCount: 3, subtaskDoneCount: 2 })).toEqual({
      text: "2/3",
      spoken: "2 of 3 subtasks done",
    });
    expect(TaskFormat.subtaskProgress({ subtaskCount: 1, subtaskDoneCount: 0 })).toEqual({
      text: "0/1",
      spoken: "0 of 1 subtasks done",
    });
  });

  it("has no progress for a task without subtasks, not even 0/0", () => {
    expect(TaskFormat.subtaskProgress({ subtaskCount: 0, subtaskDoneCount: 0 })).toBeUndefined();
  });

  it.each([
    ["", ""],
    ["One line", "One line"],
    ["\n  \nSecond is first \nthird", "Second is first"],
    ["  padded  \nnext", "padded"],
  ])("takes the first line of %j as %j", (description, line) => {
    expect(TaskFormat.descriptionLine(description)).toBe(line);
  });
});
