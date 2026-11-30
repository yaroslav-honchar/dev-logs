import type { BffErrorCode, BffFailure } from "./bff.types";

import { BFF_ERROR_CODES } from "./bff.constants";

export function isBffErrorCode(value: unknown): value is BffErrorCode {
  return BFF_ERROR_CODES.some((code) => code === value);
}

export function isBffFailure(value: unknown): value is BffFailure {
  return typeof value === "object" && value !== null
    && "code" in value && isBffErrorCode(value.code)
    && "message" in value && typeof value.message === "string";
}
