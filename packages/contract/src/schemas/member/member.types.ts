import type { z } from "zod";

import type { memberSortKeySchema } from "./member.fields";
import type { memberByIdInputSchema, memberCreateInputSchema, memberListInputSchema } from "./member.inputs";
import type { memberPageSchema, memberSchema } from "./member.schema";

export type Member = z.infer<typeof memberSchema>;

export type MemberPage = z.infer<typeof memberPageSchema>;

export type MemberSortKey = z.infer<typeof memberSortKeySchema>;

export type MemberCreateInput = z.infer<typeof memberCreateInputSchema>;

export type MemberByIdInput = z.infer<typeof memberByIdInputSchema>;

export type MemberListInput = z.infer<typeof memberListInputSchema>;
