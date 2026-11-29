import type { Member } from "@packages/contract";

import { DomainError } from "../../shared/errors/domain.error";

export class MemberNameTakenError extends DomainError<{ member: Member }> {
  readonly code = "MEMBER_NAME_TAKEN";

  constructor(member: Member) {
    super("A member with this name already exists", { member });
  }
}

export class SimilarMembersError extends DomainError<{ suggestions: Member[] }> {
  readonly code = "SIMILAR_MEMBERS";

  constructor(suggestions: Member[]) {
    super("Members with a similar name already exist", { suggestions });
  }
}
