import { DomainError } from "./domain.error";

export class NotFoundError extends DomainError {
  readonly code = "NOT_FOUND";

  constructor(subject: string) {
    super(`${subject} not found`);
  }
}
