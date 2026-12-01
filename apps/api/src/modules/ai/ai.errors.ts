import { DomainError } from "../../shared/errors/domain.error";

// The messages are the contract's: `ContractErrorMapper` sends them to the client, so they name no provider detail.
export class AiUnavailableError extends DomainError {
  readonly code = "AI_UNAVAILABLE";

  // `cause` (the provider failure) is for the log serializer only, which writes class names and codes, never text.
  constructor(cause: unknown) {
    super("AI is unavailable");
    this.cause = cause;
  }
}

export class InvalidAgentOutputError extends DomainError {
  readonly code = "INVALID_AGENT_OUTPUT";

  constructor() {
    super("The AI returned an invalid answer");
  }
}
