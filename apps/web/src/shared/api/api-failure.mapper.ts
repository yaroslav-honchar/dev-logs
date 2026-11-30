import { ORPCError } from "@packages/contract/client";

import type { BffErrorCode, BffFailure, BffIssue } from "../bff";

import { BFF_ERROR_MESSAGES, BFF_ERROR_STATUSES, createBffFailure } from "../bff";

// API codes the browser may learn as they are; every other API code is INTERNAL.
const FORWARDED_API_CODES: readonly BffErrorCode[] = [
  "BAD_REQUEST",
  "NOT_FOUND",
  "TOO_MANY_REQUESTS",
];

type Issue = { readonly path?: readonly PropertyKey[]; readonly message: string };

// The only place an API error becomes something the browser may see: a fixed message and a stable code.
export class ApiFailureMapper {
  static fromError(error: unknown): BffFailure {
    // Anything that is not an API answer (connection refused, reset, timeout) means the API cannot be reached.
    if (!(error instanceof ORPCError)) return createBffFailure("UNAVAILABLE");
    const code = FORWARDED_API_CODES.find((forwarded) => forwarded === error.code);

    return code === undefined ? createBffFailure("INTERNAL") : ApiFailureMapper.withExtras(code, error.data);
  }

  static fromIssues(issues: readonly Issue[]): BffFailure {
    return { ...createBffFailure("BAD_REQUEST"), issues: issues.map((issue) => ApiFailureMapper.toIssue(issue)) };
  }

  static toStatus(failure: BffFailure): number {
    return BFF_ERROR_STATUSES[failure.code];
  }

  private static withExtras(code: BffErrorCode, data: unknown): BffFailure {
    const failure = createBffFailure(code);

    if (code === "BAD_REQUEST") return { ...failure, issues: ApiFailureMapper.readIssues(data) };
    return failure;
  }

  private static readIssues(data: unknown): BffIssue[] {
    if (typeof data !== "object" || data === null || !("issues" in data) || !Array.isArray(data.issues)) return [];
    return data.issues
      .filter((issue) => ApiFailureMapper.isIssue(issue))
      .map((issue) => ({ ...ApiFailureMapper.toIssue(issue), message: BFF_ERROR_MESSAGES.BAD_REQUEST }));
  }

  private static isIssue(value: unknown): value is Issue {
    return typeof value === "object" && value !== null && "message" in value && typeof value.message === "string";
  }

  private static toIssue(issue: Issue): BffIssue {
    return { path: (issue.path ?? []).map(String).join("."), message: issue.message };
  }
}
