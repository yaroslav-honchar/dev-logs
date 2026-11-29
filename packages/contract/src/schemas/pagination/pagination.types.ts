import type { z } from "zod";

import type { paginationSortOrderSchema } from "./pagination.fields";
import type { paginationMetaSchema } from "./pagination.schema";

export type PaginationSortOrder = z.infer<typeof paginationSortOrderSchema>;

export type PaginationMeta = z.infer<typeof paginationMetaSchema>;
