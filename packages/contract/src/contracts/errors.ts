import { z } from "zod";

// oRPC rejects input that fails the schema with BAD_REQUEST and the list of issues.
const validationIssuesSchema = z.object({
  issues: z.array(
    z.object({
      message: z.string(),
      path: z.array(z.union([z.string(), z.number()])).optional(),
    }),
  ),
});

export const validationError = { status: 400, message: "Validation failed", data: validationIssuesSchema } as const;

export const notFoundError = { status: 404, message: "Not found" } as const;

// A subtask cannot have subtasks: create under a subtask, or decompose a subtask.
export const taskSubtaskDepthError = { status: 409, message: "A subtask cannot have subtasks" } as const;

// Not declared per route; the API adds the messages.
const ERROR_TRANSPORT_STATUS_BY_CODE = {
  FORBIDDEN: 403,
  LENGTH_REQUIRED: 411,
  PAYLOAD_TOO_LARGE: 413,
  UNSUPPORTED_MEDIA_TYPE: 415,
  TOO_MANY_REQUESTS: 429,
  INTERNAL_SERVER_ERROR: 500,
} as const;

export type ErrorTransportCode = keyof typeof ERROR_TRANSPORT_STATUS_BY_CODE;

export const ERROR_TRANSPORT = Object.fromEntries(
  Object.entries(ERROR_TRANSPORT_STATUS_BY_CODE).map(([code, status]) => [code, { code, status }]),
) as {
  readonly [Code in ErrorTransportCode]: {
    readonly code: Code;
    readonly status: (typeof ERROR_TRANSPORT_STATUS_BY_CODE)[Code];
  };
};

// Shared by every AI route: the provider failed (network, key, quota, time-out); no provider text is returned.
export const aiUnavailableError = { status: 503, message: "AI is unavailable" } as const;

// The model's output stayed invalid after the repair attempt.
export const invalidAgentOutputError = { status: 502, message: "The AI returned an invalid answer" } as const;
