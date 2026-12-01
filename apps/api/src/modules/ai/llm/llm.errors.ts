export type LlmProviderFailureKind = "network" | "auth" | "quota" | "timeout" | "provider";

// The provider could not give an answer. The message is the kind only: provider text never travels with it, and
// `code` is what the error log shows. `cause` keeps the original error for the log serializer (class and code only).
export class LlmProviderError extends Error {
  constructor(readonly code: LlmProviderFailureKind, cause?: unknown) {
    super(`LLM provider failure: ${code}`, { cause });
    this.name = new.target.name;
  }
}
