import type { BffErrorCode, BffFailure } from "./bff.types";

import { BFF_ERROR_MESSAGES } from "./bff.constants";
import { BffRequestError } from "./bff.errors";

export const createBffFailure = (code: BffErrorCode): BffFailure => {
  return { code, message: BFF_ERROR_MESSAGES[code] };
};

// What a failed read shows the user: the failure the web server sent, or INTERNAL for anything else (a broken answer).
export const toBffFailure = (error: unknown): BffFailure => {
  return error instanceof BffRequestError ? error.failure : createBffFailure("INTERNAL");
};
