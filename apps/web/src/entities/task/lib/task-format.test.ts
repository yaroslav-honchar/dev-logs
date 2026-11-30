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

  it.each([
    [0, "No subtasks"],
    [1, "1 subtask"],
    [2, "2 subtasks"],
  ])("says %i subtasks as %j", (count, text) => {
    expect(TaskFormat.subtasks(count)).toBe(text);
  });
});
