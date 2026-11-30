import { ERROR_TRANSPORT } from "@packages/contract";

import type { ErrorDefinition } from "./errors.types";

// The transport-level failures that are not declared per route in the contract. Codes and statuses match the ones oRPC
// uses for its own errors (`PAYLOAD_TOO_LARGE`, `BAD_REQUEST`, ...), so a client sees one family of codes.
// `NOT_FOUND` and `BAD_REQUEST` below stay literal: the contract declares them per route with its own messages, and
// these two are the transport answers (unknown route, malformed request) of the same oRPC codes.
export const ERROR_ROUTE_NOT_FOUND: ErrorDefinition = {
  code: "NOT_FOUND",
  status: 404,
  message: "Route not found",
};

export const ERROR_TOO_MANY_REQUESTS: ErrorDefinition = {
  ...ERROR_TRANSPORT.TOO_MANY_REQUESTS,
  message: "Too many requests, try again later",
};

// Written by the `clientError` handler for a request Node's parser rejected; the parser's own text is never sent.
export const ERROR_BAD_REQUEST: ErrorDefinition = {
  code: "BAD_REQUEST",
  status: 400,
  message: "Malformed request",
};

export const ERROR_INTERNAL_SERVER: ErrorDefinition = {
  ...ERROR_TRANSPORT.INTERNAL_SERVER_ERROR,
  message: "Internal server error",
};

export const ERROR_LENGTH_REQUIRED: ErrorDefinition = {
  ...ERROR_TRANSPORT.LENGTH_REQUIRED,
  message: "Send the body with a Content-Length header, not chunked",
};

export const ERROR_UNSUPPORTED_MEDIA_TYPE: ErrorDefinition = {
  ...ERROR_TRANSPORT.UNSUPPORTED_MEDIA_TYPE,
  message: "Content-Type must be application/json",
};

// Host or cross-site refusal; the message names no value and no reason, so a probe learns nothing.
export const ERROR_FORBIDDEN: ErrorDefinition = {
  ...ERROR_TRANSPORT.FORBIDDEN,
  message: "Request refused",
};

// Longest `cause` chain the log serializer follows.
export const ERROR_LOG_MAX_CAUSES = 5;
export const ERROR_LOG_MESSAGE = "Unexpected error";
