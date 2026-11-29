export const PAGINATION_DEFAULT_PAGE = 1;
export const PAGINATION_DEFAULT_PER_PAGE = 10;
export const PAGINATION_MAX_PER_PAGE = 100;
export const PAGINATION_MAX_SEARCH_LENGTH = 255;
// C0 control characters and DEL: never part of a search the user typed.
// eslint-disable-next-line no-control-regex -- matching control characters is the point
export const PAGINATION_SEARCH_FORBIDDEN_PATTERN = /[\u0000-\u001F\u007F]/;
