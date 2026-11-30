import type { BffFailure } from "./bff.types";

export class BffRequestError extends Error {
  readonly failure: BffFailure;

  constructor(failure: BffFailure) {
    super(failure.message);
    this.name = "BffRequestError";
    this.failure = failure;
  }
}
