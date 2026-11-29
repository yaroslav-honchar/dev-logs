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
