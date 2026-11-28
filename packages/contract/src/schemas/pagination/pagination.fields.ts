import { z } from "zod";

export const paginationSortOrderSchema = z.enum(["asc", "desc"]);
