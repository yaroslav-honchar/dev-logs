import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { ConfigValidationError } from "./config.errors";
import { loadConfig } from "./config.loader";

describe("loadConfig", () => {
  let directory: string;
  let savedApiUrl: string | undefined;

  beforeEach(() => {
    directory = mkdtempSync(join(tmpdir(), "devlog-web-config-"));
    savedApiUrl = process.env.API_URL;
    delete process.env.API_URL;
  });

  afterEach(() => {
    rmSync(directory, { force: true, recursive: true });
    if (savedApiUrl === undefined) delete process.env.API_URL;
    else process.env.API_URL = savedApiUrl;
  });

  it("loads the value from the env file", () => {
    const file = join(directory, ".env");

    writeFileSync(file, "API_URL=http://127.0.0.1:4100\n");

    expect(loadConfig(file).get("apiUrl")).toBe("http://127.0.0.1:4100");
  });

  it("keeps a value already set in the shell over the file", () => {
    const file = join(directory, ".env");

    writeFileSync(file, "API_URL=http://127.0.0.1:4100\n");
    process.env.API_URL = "http://127.0.0.1:4200";

    expect(loadConfig(file).get("apiUrl")).toBe("http://127.0.0.1:4200");
  });

  it("accepts a missing file when the shell has the value", () => {
    process.env.API_URL = "http://127.0.0.1:4200";

    expect(loadConfig(join(directory, "missing.env")).get("apiUrl")).toBe("http://127.0.0.1:4200");
  });

  it("reports the missing variable, not a crash, when the file and the value are both absent", () => {
    expect(() => loadConfig(join(directory, "missing.env"))).toThrow(ConfigValidationError);
  });
});
