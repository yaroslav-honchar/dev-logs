import { z } from "zod";

import { createPaginationResponseSchema } from "../pagination";
import { memberIdSchema } from "./member.fields";

export const memberSchema = z.object({
  id: memberIdSchema,
  name: z.string(),
  createdAt: z.iso.datetime(),
});

export const memberPageSchema = createPaginationResponseSchema(memberSchema);
