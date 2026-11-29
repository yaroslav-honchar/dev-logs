import { z } from "zod";

export const memberIdSchema = z.uuid();

export const memberSortKeySchema = z.enum(["name"]);
