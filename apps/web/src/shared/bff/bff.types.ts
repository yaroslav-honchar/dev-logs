import type { BFF_ERROR_CODES } from "./bff.constants";

export type BffErrorCode = (typeof BFF_ERROR_CODES)[number];

export type BffIssue = {
  readonly path: string;
  readonly message: string;
};

export type BffFailure = {
  readonly code: BffErrorCode;
  readonly message: string;
  readonly issues?: readonly BffIssue[];
};

export type BffResult<Data> =
  | { readonly ok: true; readonly data: Data }
  | { readonly ok: false; readonly error: BffFailure };
