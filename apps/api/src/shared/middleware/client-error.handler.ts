import type { Server } from "node:http";
import type { Duplex } from "node:stream";

import { inject, injectable } from "inversify";

import { ErrorResponseBuilder } from "../errors/error-response.builder";
import { ERROR_BAD_REQUEST } from "../errors/errors.constants";
import {
  SECURITY_CONTENT_TYPE_OPTIONS_HEADER,
  SECURITY_CONTENT_TYPE_OPTIONS_VALUE,
  SECURITY_FRAME_ANCESTORS,
  SECURITY_FRAME_ANCESTORS_DIRECTIVE,
  SECURITY_FRAME_OPTIONS_ACTION,
  SECURITY_FRAME_OPTIONS_HEADER,
} from "./middleware.constants";

// Node's parser answers a bad request before Express, so the contract error shape and the security headers are written
// here. The socket is destroyed only after the answer is flushed.
@injectable()
export class ClientErrorHandler {
  private readonly response: string;

  constructor(@inject(ErrorResponseBuilder) builder: ErrorResponseBuilder) {
    const body = JSON.stringify(builder.build(ERROR_BAD_REQUEST));

    this.response = [
      `HTTP/1.1 ${ERROR_BAD_REQUEST.status} Bad Request`,
      "Content-Type: application/json",
      `Content-Length: ${Buffer.byteLength(body)}`,
      `${SECURITY_CONTENT_TYPE_OPTIONS_HEADER}: ${SECURITY_CONTENT_TYPE_OPTIONS_VALUE}`,
      `${SECURITY_FRAME_OPTIONS_HEADER}: ${SECURITY_FRAME_OPTIONS_ACTION.toUpperCase()}`,
      `Content-Security-Policy: ${SECURITY_FRAME_ANCESTORS_DIRECTIVE} ${SECURITY_FRAME_ANCESTORS.join(" ")}`,
      "Connection: close",
      "",
      body,
    ].join("\r\n");
  }

  attach(server: Server): void {
    server.on("clientError", (_error, socket) => this.handle(socket));
  }

  // The request bytes and the parser's message are neither logged nor sent back.
  handle(socket: Duplex): void {
    if (socket.writable && !socket.destroyed) {
      // Destroy only once the answer is flushed, or the client could get a reset instead of the 400.
      socket.end(this.response, () => socket.destroy());
      return;
    }

    socket.destroy();
  }
}
