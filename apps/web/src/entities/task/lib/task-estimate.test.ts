import { TASK_MAX_ESTIMATE_MINUTES } from "@packages/contract";
import { describe, expect, it } from "vitest";

import { TaskEstimate } from "./task-estimate";

describe("TaskEstimate.parse", () => {
  it.each([
    ["1d 4h", 720],
    ["90m", 90],
    ["2w", 4800],
    ["4h 1d", 720],
    ["  3h  ", 180],
    ["1D 4H", 720],
    ["1d4h", 720],
    ["1w 1d 1h 1m", 2400 + 480 + 60 + 1],
    ["1m", 1],
    ["52w", TASK_MAX_ESTIMATE_MINUTES],
    ["0d 2h", 120],
  ])("reads %j as %i minutes", (text, minutes) => {
    expect(TaskEstimate.parse(text)).toEqual({ kind: "minutes", minutes });
  });

  it.each(["", "   "])("reads %j as no estimate", (text) => {
    expect(TaskEstimate.parse(text)).toEqual({ kind: "none" });
  });

  it.each([
    "5",
    "3x",
    "2y",
    "h",
    "-2h",
    "1.5h",
    "1h 2h",
    "1H 1h",
    "0h",
    "0d 0m",
    "1 d",
    "1d, 4h",
    "1d 4",
    "53w",
    "124801m",
    `${"9".repeat(400)}m`,
  ])("rejects %j", (text) => {
    expect(TaskEstimate.parse(text)).toEqual({ kind: "invalid" });
  });
});

describe("TaskEstimate.format", () => {
  it.each([
    [720, "1d 4h (12h)"],
    [4800, "2w (80h)"],
    [750, "1d 4h 30m (12.5h)"],
    [90, "1h 30m"],
    [30, "30m"],
    [240, "4h"],
    [500, "1d 20m (8.33h)"],
    [480, "1d (8h)"],
    [TASK_MAX_ESTIMATE_MINUTES, "52w (2080h)"],
  ])("shows %i minutes as %j", (minutes, text) => {
    expect(TaskEstimate.format(minutes)).toBe(text);
  });

  it("leaves the hours total out when asked", () => {
    expect(TaskEstimate.format(720, { withTotal: false })).toBe("1d 4h");
    expect(TaskEstimate.format(4800, { withTotal: false })).toBe("2w");
  });

  it("shows text typed in another form in the standard form", () => {
    const parsed = TaskEstimate.parse("90m");

    expect(parsed.kind === "minutes" && TaskEstimate.format(parsed.minutes)).toBe("1h 30m");
  });
});
