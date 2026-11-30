export const BFF_ERROR_CODES = [
  "BAD_REQUEST",
  "NOT_FOUND",
  "TOO_MANY_REQUESTS",
  "UNAVAILABLE",
  "INTERNAL",
] as const;

export const BFF_BASE_PATH = "/api";

export const BFF_ERROR_MESSAGES = {
  BAD_REQUEST: "The request is not valid.",
  NOT_FOUND: "Not found.",
  TOO_MANY_REQUESTS: "Too many requests. Try again in a minute.",
  UNAVAILABLE: "The data could not be loaded. Try again.",
  INTERNAL: "Something went wrong.",
} as const satisfies Record<(typeof BFF_ERROR_CODES)[number], string>;

export const BFF_ERROR_STATUSES = {
  BAD_REQUEST: 400,
  NOT_FOUND: 404,
  TOO_MANY_REQUESTS: 429,
  UNAVAILABLE: 503,
  INTERNAL: 500,
} as const satisfies Record<(typeof BFF_ERROR_CODES)[number], number>;
