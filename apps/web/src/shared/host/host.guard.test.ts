import { describe, expect, it } from "vitest";

import { HostGuard } from "./host.guard";

describe("HostGuard.isOwnHost", () => {
  it("accepts the loopback address with the served port", () => {
    expect(HostGuard.isOwnHost("127.0.0.1:3000", undefined)).toBe(true);
    expect(HostGuard.isOwnHost("127.0.0.1:3000", "")).toBe(true);
    expect(HostGuard.isOwnHost("127.0.0.1:3791", "3791")).toBe(true);
  });

  it.each([
    null,
    "",
    "evil.example:3000",
    "evil.example",
    "localhost:3000",
    "127.0.0.1",
    "127.0.0.1:3001",
    "127.0.0.1:3000.evil.example",
    "127.0.0.1:3000:1",
    " 127.0.0.1:3000",
    "127.0.0.1.evil.example:3000",
  ])("refuses %s", (host) => {
    expect(HostGuard.isOwnHost(host, undefined)).toBe(false);
  });

  it("refuses the default port when the server listens on another", () => {
    expect(HostGuard.isOwnHost("127.0.0.1:3000", "3791")).toBe(false);
  });
});
