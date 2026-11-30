import { memberListInputSchema, PAGINATION_DEFAULT_PAGE } from "@packages/contract";

export type MemberListOptions = {
  readonly page: number;
  readonly search?: string;
};

const PAGE_PARAM = "page";
const SEARCH_PARAM = "search";

// The member list options as they live in the address: an invalid value falls back to its default, silently.
export class MemberListOptionsCodec {
  static read(params: URLSearchParams): MemberListOptions {
    const page = memberListInputSchema.shape.page.safeParse(params.get(PAGE_PARAM) ?? undefined);
    const search = memberListInputSchema.shape.search.safeParse(params.get(SEARCH_PARAM) ?? undefined);

    return {
      page: page.success ? page.data : PAGINATION_DEFAULT_PAGE,
      search: search.success ? search.data : undefined,
    };
  }

  static write(options: MemberListOptions): URLSearchParams {
    const params = new URLSearchParams();

    if (options.page !== PAGINATION_DEFAULT_PAGE) params.set(PAGE_PARAM, String(options.page));
    if (options.search !== undefined) params.set(SEARCH_PARAM, options.search);
    return params;
  }
}
