import { describe, expect, it } from "vitest";

import type { ConfigSource } from "./config.types";

import { ConfigValidationError } from "./config.errors";
import { ConfigService } from "./config.service";

const SECRET = "sk-test-secret-value";
const validSource: ConfigSource = {
  OPENAI_API_KEY: SECRET,
  API_HOST: "127.0.0.1",
  API_PORT: "4000",
  DATABASE_PATH: "data/test.db",
};

function failureOf(source: ConfigSource): Error {
  try {
    new ConfigService(source);
  } catch (error) {
    return error as Error;
  }
  throw new Error("The configuration was accepted");
}

describe("ConfigService", () => {
  it("reads the values, with the port as a number and the database path absolute", () => {
    const config = new ConfigService(validSource);

    expect(config.get("OPENAI_API_KEY")).toBe(SECRET);
    expect(config.get("API_PORT")).toBe(4000);
    expect(config.get("DATABASE_PATH")).toMatch(/^\/.*data\/test\.db$/);
  });

  it("names a missing variable and never prints another variable's value", () => {
    const failure = failureOf({ ...validSource, OPENAI_API_KEY: undefined });

    expect(failure).toBeInstanceOf(ConfigValidationError);
    expect(failure.message).toContain("OPENAI_API_KEY");
    expect(failure.message).not.toContain("127.0.0.1");
  });

  it("names an empty variable", () => {
    const failure = failureOf({ ...validSource, OPENAI_API_KEY: "" });

    expect(failure.message).toContain("OPENAI_API_KEY");
  });

  it.each(["abc", "80", "65536", "1024.5", ""])("refuses API_PORT=%j, names it and does not print the value or the secret", (port) => {
    const failure = failureOf({ ...validSource, API_PORT: port });

    expect(failure.message).toContain("API_PORT");
    expect(failure.message).not.toContain(SECRET);
    if (port !== "") expect(failure.message).not.toContain(port);
  });

  it.each(["0.0.0.0", "::", "[::]", "0", "::0", "0:0:0:0:0:0:0:0", "[0:0:0:0:0:0:0:0]", "::ffff:0.0.0.0", "000.000.000.000", " 0.0.0.0 "])("refuses API_HOST=%s and names the variable", (host) => {
    const failure = failureOf({ ...validSource, API_HOST: host });

    expect(failure.message).toContain("API_HOST");
    expect(failure.message).toContain("unspecified");
  });

  it.each(["127.0.0.1", "::1", "localhost", "192.168.1.5", "10"])("accepts API_HOST=%s", (host) => {
    expect(new ConfigService({ ...validSource, API_HOST: host }).get("API_HOST")).toBe(host);
  });

  it.each(["1024", "65535"])("accepts API_PORT=%s", (port) => {
    expect(new ConfigService({ ...validSource, API_PORT: port }).get("API_PORT")).toBe(Number(port));
  });

  it("lists every wrong variable in one message", () => {
    const failure = failureOf({ OPENAI_API_KEY: "", API_HOST: "h", API_PORT: "abc" });

    for (const name of ["OPENAI_API_KEY", "API_PORT", "DATABASE_PATH"]) expect(failure.message).toContain(name);
  });
});
