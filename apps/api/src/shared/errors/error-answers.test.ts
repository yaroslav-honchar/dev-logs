import type { Server } from "node:http";
import type { AddressInfo } from "node:net";

import express from "express";
import { Container } from "inversify";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { pino } from "pino";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { AppFactory } from "../../app";
import { appModule } from "../../app.module";
import { ConfigService } from "../../config/config.service";
import { CONFIG_SOURCE_TOKEN } from "../../config/config.tokens";
import { DbAdapter } from "../../db/db.adapter";
import { dbModule } from "../../db/db.module";
import { membersModule } from "../../modules/members";
import { tasksModule } from "../../modules/tasks";
import { clockModule } from "../clock/clock.module";
import { LOGGER_REDACT_PATHS, LOGGER_REDACTED_VALUE } from "../logger/logger.constants";
import { loggerModule } from "../logger/logger.module";
import { LoggerService } from "../logger/logger.service";
import { ErrorHandlerMiddleware } from "../middleware/error-handler.middleware";
import { middlewareModule } from "../middleware/middleware.module";
import { ERROR_LOG_MESSAGE } from "./errors.constants";
import { errorsModule } from "./errors.module";

const TITLE = "SECRET-TITLE-q7";
const DESCRIPTION = "SECRET-DESCRIPTION-q7";
const PINO_ERROR_LEVEL = 50;

// The real logger writing into memory, so the test reads what would reach the log file.
class CapturingLogger extends LoggerService {
  static readonly lines: string[] = [];

  override readonly pino = pino(
    { level: "info", redact: { paths: LOGGER_REDACT_PATHS, censor: LOGGER_REDACTED_VALUE } },
    { write: (line: string) => void CapturingLogger.lines.push(line) },
  );
}

function errorEntries(): Record<string, unknown>[] {
  return CapturingLogger.lines
    .map((line) => JSON.parse(line) as Record<string, unknown>)
    .filter((entry) => entry.level === PINO_ERROR_LEVEL);
}

describe("error answers of the API", () => {
  let directory: string;
  let databasePath: string;
  let server: Server;
  let baseUrl: string;

  beforeEach(async () => {
    CapturingLogger.lines.length = 0;
    directory = mkdtempSync(join(tmpdir(), "devlog-errors-test-"));
    databasePath = join(directory, "test.db");
    const container = new Container();
    container.bind(CONFIG_SOURCE_TOKEN).toConstantValue({
      OPENAI_API_KEY: "test",
      API_HOST: "127.0.0.1",
      API_PORT: "4000",
      DATABASE_PATH: databasePath,
    });
    container.bind(ConfigService).toSelf().inSingletonScope();
    container.load(
      dbModule,
      clockModule,
      errorsModule,
      loggerModule,
      middlewareModule,
      tasksModule,
      membersModule,
      appModule,
    );
    container.rebind(LoggerService).to(CapturingLogger).inSingletonScope();
    await container.get(DbAdapter).migrate();
    const listening = container.get(AppFactory).create().listen(0, "127.0.0.1");
    server = listening;
    await new Promise((resolve) => listening.once("listening", resolve));
    baseUrl = `http://127.0.0.1:${(listening.address() as AddressInfo).port}`;
  });

  afterEach(async () => {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
    rmSync(directory, { recursive: true, force: true });
  });

  function post(path: string, body: string): Promise<Response> {
    return fetch(baseUrl + path, { method: "POST", headers: { "content-type": "application/json" }, body });
  }

  it("answers an unexpected failure during a create with a generic 500 and one log entry without task text", async () => {
    // A second connection removes the table: the create fails inside the query layer.
    const other = new DatabaseSync(databasePath);
    other.exec("DROP TABLE tasks");
    other.close();

    const response = await post("/tasks", JSON.stringify({ title: TITLE, description: DESCRIPTION }));
    const text = await response.text();

    expect(response.status).toBe(500);
    expect(JSON.parse(text)).toEqual({
      defined: false,
      code: "INTERNAL_SERVER_ERROR",
      status: 500,
      message: "Internal server error",
    });
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
    const entries = errorEntries();
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({ msg: ERROR_LOG_MESSAGE, error: { name: "DrizzleQueryError" } });
    // The error entry carries the id of the request line written for the same request.
    const requestLine = CapturingLogger.lines
      .map((line) => JSON.parse(line) as { req?: { id?: string; method?: string } })
      .find((entry) => entry.req?.method === "POST");
    expect(requestLine?.req?.id).toEqual(expect.any(String));
    expect(entries[0]?.requestId).toBe(requestLine?.req?.id);
    const log = CapturingLogger.lines.join("");
    // pino-http's own "request errored" line carries no invented error.
    expect(log).not.toContain("failed with status code");
    for (const absent of [TITLE, DESCRIPTION, "INSERT", "insert", "params", "no such table"]) {
      expect(log).not.toContain(absent);
    }
  });

  it("answers malformed JSON with BAD_REQUEST, no issues and no parser text, and logs no error", async () => {
    const created = await post("/tasks", '{"title": "x", ');

    expect(created.status).toBe(400);
    const body = (await created.json()) as Record<string, unknown>;
    expect(body).toMatchObject({ defined: false, code: "BAD_REQUEST", status: 400 });
    expect("data" in body).toBe(false);
    expect(JSON.stringify(body)).not.toMatch(/JSON|token|position/i);
    expect(errorEntries()).toHaveLength(0);
  });

  it.each(["GET", "POST", "DELETE", "PUT"])("answers an unknown route with %s as a JSON 404 with headers", async (method) => {
    const response = await fetch(`${baseUrl}/nope`, { method });

    expect(response.status).toBe(404);
    expect(response.headers.get("content-type")).toContain("application/json");
    expect(await response.json()).toEqual({
      defined: false,
      code: "NOT_FOUND",
      status: 404,
      message: "Route not found",
    });
    expect(response.headers.get("content-security-policy")).toContain("frame-ancestors 'none'");
    expect(response.headers.get("x-powered-by")).toBeNull();
  });

  it("answers a chunked body with 411 and keeps answering afterwards", async () => {
    const chunk = new TextEncoder().encode("x".repeat(10 * 1024));
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        for (let sent = 0; sent < 15; sent += 1) controller.enqueue(chunk);
        controller.close();
      },
    });

    const refused = await fetch(`${baseUrl}/tasks`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: stream,
      duplex: "half",
    });

    expect(refused.status).toBe(411);
    expect(await refused.json()).toMatchObject({ defined: false, code: "LENGTH_REQUIRED", status: 411 });
    expect((await fetch(`${baseUrl}/tasks`)).status).toBe(200);
  });

  it("answers a form or text/plain create with 415 and stores nothing; a JSON create still works", async () => {
    const form = await fetch(`${baseUrl}/tasks`, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded", "origin": "https://other.example" },
      body: "title=csrf-form",
    });
    const plain = await fetch(`${baseUrl}/tasks`, { method: "POST", body: JSON.stringify({ title: "csrf-plain" }) });

    for (const refused of [form, plain]) {
      expect(refused.status).toBe(415);
      expect(await refused.json()).toMatchObject({ defined: false, code: "UNSUPPORTED_MEDIA_TYPE", status: 415 });
    }
    const list = (await (await fetch(`${baseUrl}/tasks`)).json()) as { data: unknown[] };
    expect(list.data).toHaveLength(0);
    expect((await post("/tasks", JSON.stringify({ title: "real" }))).status).toBe(201);
  });

  it("sets the security headers on a 400, a 411, a 413, a 415 and a 429 answer", async () => {
    const bad = await post("/tasks", JSON.stringify({ title: "" }));
    const large = await post("/tasks", JSON.stringify({ title: "x", padding: "p".repeat(200 * 1024) }));
    const unsupported = await fetch(`${baseUrl}/tasks`, { method: "POST", body: "{}" });
    const answers = [bad, large, unsupported];
    for (let sent = 0; sent < 100; sent += 1) await fetch(`${baseUrl}/tasks`);
    answers.push(await fetch(`${baseUrl}/tasks`));

    expect(answers.map((answer) => answer.status)).toEqual([400, 413, 415, 429]);
    for (const answer of answers) {
      expect(answer.headers.get("x-content-type-options")).toBe("nosniff");
      expect(answer.headers.get("x-frame-options")).toBe("DENY");
      expect(answer.headers.get("content-security-policy")).toContain("frame-ancestors 'none'");
    }
  });

  it("sends no Access-Control-Allow-Origin to a foreign origin, on a request or a preflight", async () => {
    const headers = { origin: "https://evil.example" };
    const simple = await fetch(`${baseUrl}/tasks`, { headers });
    const preflight = await fetch(`${baseUrl}/tasks`, {
      method: "OPTIONS",
      headers: { ...headers, "access-control-request-method": "PATCH" },
    });

    expect(simple.headers.get("access-control-allow-origin")).toBeNull();
    expect(preflight.headers.get("access-control-allow-origin")).toBeNull();
    expect(preflight.status).toBe(404);
  });

  it("answers a too large body with PAYLOAD_TOO_LARGE and an invalid one with BAD_REQUEST, without error logs", async () => {
    const large = await post("/tasks", JSON.stringify({ title: "x", padding: "p".repeat(200 * 1024) }));
    expect(large.status).toBe(413);
    expect(await large.json()).toMatchObject({ code: "PAYLOAD_TOO_LARGE", status: 413 });

    const invalid = await post("/tasks", JSON.stringify({ title: "" }));
    expect(invalid.status).toBe(400);
    expect(await invalid.json()).toMatchObject({ code: "BAD_REQUEST", defined: true });

    expect(errorEntries()).toHaveLength(0);
  });
});

describe("ErrorHandlerMiddleware", () => {
  it("answers 500 in the common shape and logs once for a rejected async middleware", async () => {
    const lines: string[] = [];
    class Logger extends LoggerService {
      override readonly pino = pino({ level: "info" }, { write: (line: string) => void lines.push(line) });
    }
    const container = new Container();
    container.bind(LoggerService).to(Logger).inSingletonScope();
    container.load(errorsModule);
    container.bind(ErrorHandlerMiddleware).toSelf();
    const app = express();
    app.use((request, _response, next) => {
      request.id = "req-9";
      next();
    });
    app.use(() => Promise.reject(new TypeError(`SECRET ${TITLE}`)));
    app.use(container.get(ErrorHandlerMiddleware).handler);
    const server = app.listen(0, "127.0.0.1");
    await new Promise((resolve) => server.once("listening", resolve));
    try {
      const response = await fetch(`http://127.0.0.1:${(server.address() as AddressInfo).port}/x`);

      expect(response.status).toBe(500);
      expect(await response.json()).toMatchObject({ code: "INTERNAL_SERVER_ERROR", status: 500 });
      expect(lines).toHaveLength(1);
      expect(lines[0]).toContain("TypeError");
      expect(JSON.parse(lines[0] ?? "{}")).toMatchObject({ requestId: "req-9" });
      expect(lines[0]).not.toContain("SECRET");
    } finally {
      server.closeAllConnections();
      await new Promise((resolve) => server.close(resolve));
    }
  });
  it("closes the connection and logs once when the failure comes after the response started", async () => {
    const lines: string[] = [];
    class Logger extends LoggerService {
      override readonly pino = pino({ level: "info" }, { write: (line: string) => void lines.push(line) });
    }
    const container = new Container();
    container.bind(LoggerService).to(Logger).inSingletonScope();
    container.load(errorsModule);
    container.bind(ErrorHandlerMiddleware).toSelf();
    const app = express();
    app.use((_request, response, next) => {
      response.write("partial");
      next(new TypeError("late"));
    });
    app.use(container.get(ErrorHandlerMiddleware).handler);
    const server = app.listen(0, "127.0.0.1");
    await new Promise((resolve) => server.once("listening", resolve));
    try {
      const response = await fetch(`http://127.0.0.1:${(server.address() as AddressInfo).port}/x`).catch(() => null);
      // Either the connection dies before the headers arrive or the body read fails; a clean full body is the bug.
      if (response) await expect(response.text()).rejects.toThrow();

      expect(lines).toHaveLength(1);
      expect(lines[0]).toContain("TypeError");
    } finally {
      server.closeAllConnections();
      await new Promise((resolve) => server.close(resolve));
    }
  });
});
