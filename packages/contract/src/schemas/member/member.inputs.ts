import { z } from "zod";

import { createPaginationOptionsSchema } from "../pagination";
import { MEMBER_DEFAULT_SORT_KEY, MEMBER_DEFAULT_SORT_ORDER, MEMBER_MAX_NAME_LENGTH } from "./member.constants";
import { memberIdSchema, memberSortKeySchema } from "./member.fields";

const memberNameSchema = z.string().trim().min(1).max(MEMBER_MAX_NAME_LENGTH);

export const memberCreateInputSchema = z.object({
  name: memberNameSchema,
  // Set after a SIMILAR_MEMBERS answer to create the member anyway; never overrides an exact duplicate.
  confirmSimilar: z.boolean().default(false),
});

export const memberParamsSchema = z.object({ id: memberIdSchema });

export const memberByIdInputSchema = z.object({ params: memberParamsSchema });

export const memberListInputSchema = createPaginationOptionsSchema({
  sortKeySchema: memberSortKeySchema,
  defaultSortKey: MEMBER_DEFAULT_SORT_KEY,
  defaultSortOrder: MEMBER_DEFAULT_SORT_ORDER,
});
