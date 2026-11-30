import type { Member } from "@packages/contract";

// What the web server tells the browser about a create request: only parsed members, never the API's own data.
export type MemberCreateReply =
  | { readonly kind: "created"; readonly member: Member }
  | { readonly kind: "taken"; readonly existing: Member }
  | { readonly kind: "similar"; readonly suggestions: readonly Member[] };
