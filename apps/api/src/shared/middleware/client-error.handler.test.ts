import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import type { Duplex } from "node:stream";

import express from "express";
import { connect } from "node:net";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ErrorResponseBuilder } from "../errors/error-response.builder";
import { ClientErrorHandler } from "./client-error.handler";
import { SecurityHeadersMiddleware } from "./security-headers.middleware";

function fakeSocket(state: { writable: boolean; destroyed?: boolean }) {
  const socket = {
    writable: state.writable,
    destroyed: state.destroyed ?? false,
    end: vi.fn((_data: string, callback?: () => void) => callback?.()),
    destroy: vi.fn(),
  };

  return socket;
}

describe("ClientErrorHandler.handle", () => {
  const handler = new ClientErrorHandler(new ErrorResponseBuilder());

  it("writes the 400 in the error shape with the security headers, then destroys a writable socket", () => {
    const socket = fakeSocket({ writable: true });

    handler.handle(socket as unknown as Duplex);

    const written = socket.end.mock.calls[0]?.[0] ?? "";
    const [head, body] = written.split("\r\n\r\n");

    expect(head).toMatch(/^HTTP\/1\.1 400 /);
    expect(head).toContain("Content-Type: application/json");
    expect(head).toContain("X-Content-Type-Options: nosniff");
    expect(head).toContain("X-Frame-Options: DENY");
    expect(head).toContain("Content-Security-Policy: frame-ancestors 'none'");
    expect(head).toContain("Connection: close");
    expect(head).toContain(`Content-Length: ${Buffer.byteLength(body ?? "")}`);
    expect(JSON.parse(body ?? "")).toEqual({
      defined: false,
      code: "BAD_REQUEST",
      status: 400,
      message: "Malformed request",
    });
    expect(socket.destroy).toHaveBeenCalledTimes(1);
  });

  it("only destroys a socket that is not writable or already destroyed", () => {
    for (const state of [{ writable: false }, { writable: true, destroyed: true }]) {
      const socket = fakeSocket(state);

      handler.handle(socket as unknown as Duplex);

      expect(socket.end).not.toHaveBeenCalled();
      expect(socket.destroy).toHaveBeenCalledTimes(1);
    }
  });
});

describe("ClientErrorHandler on a real server", () => {
  let server: Server | undefined;

  afterEach(async () => {
    const closing = server;
    server = undefined;
    if (closing) {
      closing.closeAllConnections();
      await new Promise((resolve) => closing.close(resolve));
    }
  });

  function exchange(port: number, raw: string): Promise<string> {
    return new Promise((resolve, reject) => {
      const chunks: Buffer[] = [];
      const socket = connect(port, "127.0.0.1", () => socket.write(raw));

      socket.on("data", (chunk: Buffer) => chunks.push(chunk));
      socket.on("error", reject);
      socket.on("close", () => resolve(Buffer.concat(chunks).toString()));
    });
  }

  it("answers Transfer-Encoding together with Content-Length with a JSON 400 and keeps serving", async () => {
    const app = express();
    app.use(new SecurityHeadersMiddleware().handler);
    app.get("/ok", (_request, response) => void response.json({ ok: true }));
    const listening = app.listen(0, "127.0.0.1");
    server = listening;
    new ClientErrorHandler(new ErrorResponseBuilder()).attach(listening);
    await new Promise((resolve) => listening.once("listening", resolve));
    const port = (listening.address() as AddressInfo).port;

    const answer = await exchange(
      port,
      "POST /ok HTTP/1.1\r\nHost: x\r\nTransfer-Encoding: chunked\r\nContent-Length: 5\r\n\r\n0\r\n\r\n",
    );

    expect(answer).toMatch(/^HTTP\/1\.1 400 /);
    expect(answer.toLowerCase()).toContain("x-content-type-options: nosniff");
    expect(answer.toLowerCase()).toContain("content-type: application/json");
    expect(JSON.parse(answer.slice(answer.indexOf("\r\n\r\n") + 4))).toMatchObject({
      code: "BAD_REQUEST",
      status: 400,
      defined: false,
    });
    expect((await fetch(`http://127.0.0.1:${port}/ok`)).status).toBe(200);
  });
});
