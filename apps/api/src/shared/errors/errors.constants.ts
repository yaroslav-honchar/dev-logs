import type { ErrorDefinition } from "./errors.types";

// The transport-level failures that are not declared per route in the contract. Codes and statuses match the ones oRPC
// uses for its own errors (`PAYLOAD_TOO_LARGE`, `BAD_REQUEST`, ...), so a client sees one family of codes.
export const ERROR_ROUTE_NOT_FOUND: ErrorDefinition = {
  code: "NOT_FOUND",
  status: 404,
  message: "Route not found",
};

export const ERROR_TOO_MANY_REQUESTS: ErrorDefinition = {
  code: "TOO_MANY_REQUESTS",
  status: 429,
  message: "Too many requests, try again later",
};

// Written by the `clientError` handler for a request Node's parser rejected; the parser's own text is never sent.
export const ERROR_BAD_REQUEST: ErrorDefinition = {
  code: "BAD_REQUEST",
  status: 400,
  message: "Malformed request",
};

export const ERROR_INTERNAL_SERVER: ErrorDefinition = {
  code: "INTERNAL_SERVER_ERROR",
  status: 500,
  message: "Internal server error",
};

export const ERROR_LENGTH_REQUIRED: ErrorDefinition = {
  code: "LENGTH_REQUIRED",
  status: 411,
  message: "Send the body with a Content-Length header, not chunked",
};

export const ERROR_UNSUPPORTED_MEDIA_TYPE: ErrorDefinition = {
  code: "UNSUPPORTED_MEDIA_TYPE",
  status: 415,
  message: "Content-Type must be application/json",
};

// Longest `cause` chain the log serializer follows.
export const ERROR_LOG_MAX_CAUSES = 5;
export const ERROR_LOG_MESSAGE = "Unexpected error";
