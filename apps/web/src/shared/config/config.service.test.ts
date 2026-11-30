import { describe, expect, it } from "vitest";

import type { ConfigSource } from "./config.types";

import {
  CONFIG_API_URL_LOOPBACK_MESSAGE,
  CONFIG_API_URL_MESSAGE,
  CONFIG_API_URL_PATH_MESSAGE,
  CONFIG_API_URL_PORT_MESSAGE,
  CONFIG_API_URL_SCHEME_MESSAGE,
  CONFIG_REQUIRED_MESSAGE,
} from "./config.constants";
import { ConfigValidationError } from "./config.errors";
import { ConfigService } from "./config.service";

const failureOf = (source: ConfigSource): Error => {
  try {
    new ConfigService(source);
  } catch (error) {
    return error as Error;
  }

  throw new Error("The configuration was accepted");
};

describe("ConfigService", () => {
  it.each(["http://127.0.0.1:4000", "http://localhost:4000/", "http://[::1]:4000"])("accepts API_URL=%s", (url) => {
    expect(new ConfigService({ API_URL: url }).get("apiUrl")).toBe(new URL(url).origin);
  });

  it("names a missing API_URL", () => {
    const failure = failureOf({});

    expect(failure).toBeInstanceOf(ConfigValidationError);
    expect(failure.message).toContain(`API_URL ${CONFIG_REQUIRED_MESSAGE}`);
  });

  it.each([
    ["", CONFIG_REQUIRED_MESSAGE],
    ["not a url", CONFIG_API_URL_MESSAGE],
    ["https://127.0.0.1:4000", CONFIG_API_URL_SCHEME_MESSAGE],
    ["ftp://127.0.0.1:4000", CONFIG_API_URL_SCHEME_MESSAGE],
    ["http://127.0.0.1", CONFIG_API_URL_PORT_MESSAGE],
    ["http://127.0.0.1:80", CONFIG_API_URL_PORT_MESSAGE],
    ["http://127.0.0.1:4000/api", CONFIG_API_URL_PATH_MESSAGE],
    ["http://127.0.0.1:4000/x", CONFIG_API_URL_PATH_MESSAGE],
    ["http://evil.example:4000", CONFIG_API_URL_LOOPBACK_MESSAGE],
    ["http://192.168.1.5:4000", CONFIG_API_URL_LOOPBACK_MESSAGE],
    ["http://0.0.0.0:4000", CONFIG_API_URL_LOOPBACK_MESSAGE],
  ])("refuses API_URL=%j with its own reason and does not print the value", (url, reason) => {
    const failure = failureOf({ API_URL: url });

    expect(failure.message).toContain(`API_URL ${reason}`);

    for (const other of [
      CONFIG_API_URL_MESSAGE,
      CONFIG_API_URL_SCHEME_MESSAGE,
      CONFIG_API_URL_PORT_MESSAGE,
      CONFIG_API_URL_PATH_MESSAGE,
      CONFIG_API_URL_LOOPBACK_MESSAGE,
      CONFIG_REQUIRED_MESSAGE,
    ]) {
      if (other !== reason) expect(failure.message).not.toContain(other);
    }

    if (url !== "") expect(failure.message).not.toContain(url);
  });
});
