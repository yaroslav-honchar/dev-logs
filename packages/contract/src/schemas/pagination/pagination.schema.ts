import { z } from "zod";

export const paginationMetaSchema = z.object({
  page: z.number().int().min(1),
  perPage: z.number().int().min(1),
  itemCount: z.number().int().min(0),
  pageCount: z.number().int().min(0),
  hasPreviousPage: z.boolean(),
  hasNextPage: z.boolean(),
});

export function createPaginationResponseSchema<Item extends z.ZodType>(itemSchema: Item) {
  return z.object({
    data: z.array(itemSchema),
    meta: paginationMetaSchema,
  });
}
