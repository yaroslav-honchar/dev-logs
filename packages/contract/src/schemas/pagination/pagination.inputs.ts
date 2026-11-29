import { z } from "zod";

import type { PaginationSortOrder } from "./pagination.types";

import {
  PAGINATION_DEFAULT_PAGE,
  PAGINATION_DEFAULT_PER_PAGE,
  PAGINATION_MAX_PER_PAGE,
  PAGINATION_MAX_SEARCH_LENGTH,
  PAGINATION_SEARCH_FORBIDDEN_PATTERN,
} from "./pagination.constants";
import { paginationSortOrderSchema } from "./pagination.fields";

// List requests arrive as query strings, so a number may come as a numeric string.
const paginationNumberSchema = z
  .union([z.number(), z.string().regex(/^\d+$/).transform(Number)])
  .pipe(z.number().int().min(1));

interface PaginationOptionsConfig<SortKey extends string> {
  sortKeySchema: z.ZodEnum<{ [Key in SortKey]: Key }>;
  defaultSortKey: NoInfer<SortKey>;
  defaultSortOrder: PaginationSortOrder;
}

export function createPaginationOptionsSchema<SortKey extends string>({
  sortKeySchema,
  defaultSortKey,
  defaultSortOrder,
}: PaginationOptionsConfig<SortKey>) {
  return z.object({
    page: paginationNumberSchema.default(PAGINATION_DEFAULT_PAGE),
    perPage: paginationNumberSchema.pipe(z.number().max(PAGINATION_MAX_PER_PAGE)).default(PAGINATION_DEFAULT_PER_PAGE),
    sortKey: sortKeySchema.default(defaultSortKey),
    sortOrder: paginationSortOrderSchema.default(defaultSortOrder),
    search: z
      .string()
      .max(PAGINATION_MAX_SEARCH_LENGTH)
      .refine((value) => !PAGINATION_SEARCH_FORBIDDEN_PATTERN.test(value), "search must not contain control characters")
      .transform((value) => value.trim() || undefined)
      .optional(),
  });
}
