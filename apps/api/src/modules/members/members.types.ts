import type { Member, MemberListInput } from "@packages/contract";

// A member as stored: the API's fields plus the name's normalised form and length (see `MemberNameMatcher`), which the
// database indexes for the duplicate and similar-name checks.
export type NewMember = Member & { nameNormalized: string; nameLength: number };

export type MembersListQuery = MemberListInput;

export interface MembersListResult {
  items: Member[];
  itemCount: number;
}

export interface NameLengthRange {
  min: number;
  max: number;
}
