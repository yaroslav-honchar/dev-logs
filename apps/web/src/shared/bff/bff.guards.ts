import type { BffErrorCode, BffFailure } from "./bff.types";

import { BFF_ERROR_CODES } from "./bff.constants";

export const isBffErrorCode = (value: unknown): value is BffErrorCode => {
  return BFF_ERROR_CODES.some((code) => code === value);
};

export const isBffFailure = (value: unknown): value is BffFailure => {
  return typeof value === "object" && value !== null
    && "code" in value && isBffErrorCode(value.code)
    && "message" in value && typeof value.message === "string";
};
