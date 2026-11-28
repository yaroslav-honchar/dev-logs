import { paginationSortOrderSchema } from "../pagination";
import { memberSortKeySchema } from "./member.fields";

export const MEMBER_MAX_NAME_LENGTH = 40;

export const MEMBER_DEFAULT_SORT_KEY = memberSortKeySchema.enum.name;
export const MEMBER_DEFAULT_SORT_ORDER = paginationSortOrderSchema.enum.asc;
