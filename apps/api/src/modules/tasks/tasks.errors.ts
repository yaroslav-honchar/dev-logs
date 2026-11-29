import { DomainError } from "../../shared/errors/domain.error";

export class SubtaskDepthError extends DomainError {
  readonly code = "SUBTASK_DEPTH";

  constructor() {
    super("A subtask cannot have subtasks");
  }
}
