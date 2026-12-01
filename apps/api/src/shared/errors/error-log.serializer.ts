import { injectable } from "inversify";

import { ERROR_LOG_MAX_CAUSES } from "./errors.constants";

export interface SerializedErrorCause {
  readonly name: string;
  readonly code?: string | number;
  readonly errcode?: number;
}

export interface SerializedError extends SerializedErrorCause {
  readonly causes?: readonly SerializedErrorCause[];
  readonly stack?: string;
}

const STACK_FRAME = /^\s+at /;

// What may be logged about a failure: kind and codes, never text. The message of a query error holds the SQL and its
// bound values (task titles, descriptions), so no `message` is copied, and the stack is cut down to its frames, since
// its first line repeats the message.
@injectable()
export class ErrorLogSerializer {
  serialize(error: unknown): SerializedError {
    const own = this.describe(error);
    const causes: SerializedErrorCause[] = [];

    for (
      let cause = error instanceof Error ? error.cause : undefined;
      cause !== undefined && causes.length < ERROR_LOG_MAX_CAUSES;
      cause = cause instanceof Error ? cause.cause : undefined
    ) {
      causes.push(this.describe(cause));
    }

    const stack = error instanceof Error ? this.framesOf(error) : undefined;

    return { ...own, ...(causes.length > 0 && { causes }), ...(stack && { stack }) };
  }

  private describe(error: unknown): SerializedErrorCause {
    if (!(error instanceof Error)) return { name: `Non-error thrown (${typeof error})` };

    const { code, errcode } = error as { code?: unknown; errcode?: unknown };

    return {
      // The class name: query errors carry the generic name "Error" but are their own class.
      name: error.constructor.name || error.name,
      ...((typeof code === "string" || typeof code === "number") && { code }),
      ...(typeof errcode === "number" && { errcode }),
    };
  }

  private framesOf(error: Error): string | undefined {
    if (!error.stack) return undefined;

    // The message may span several lines, so it is removed as a whole before the frames are picked.
    const withoutMessage = error.message ? error.stack.replace(error.message, "") : error.stack;
    const frames = withoutMessage.split("\n").filter((line) => STACK_FRAME.test(line));

    return frames.length > 0 ? frames.join("\n") : undefined;
  }
}
