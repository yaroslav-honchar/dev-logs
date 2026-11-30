import type { BffResult } from "../../../shared/bff";
import type { MemberCreateReply } from "./member-create-reply";

export type MemberCreateOutcome = MemberCreateReply | { readonly kind: "failed"; readonly message: string };

// What the form shows after the Server Action answered.
export class MemberCreateOutcomes {
  static from(result: BffResult<MemberCreateReply>): MemberCreateOutcome {
    return result.ok ? result.data : { kind: "failed", message: result.error.message };
  }
}
