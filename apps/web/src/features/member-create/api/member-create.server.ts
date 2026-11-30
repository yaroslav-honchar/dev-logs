import "server-only";
import type { MemberCreateInput } from "@packages/contract";
import type { ApiClient } from "@packages/contract/client";

import { memberSchema } from "@packages/contract";
import { isDefinedError, safe } from "@packages/contract/client";

import type { MemberCreateReply } from "../model/member-create-reply";

export class MemberCreateReplies {
  // The two member refusals are answers, not failures: they are parsed with the contract schema and become replies.
  // Anything else is thrown for `callApi` to map to a safe failure.
  static async request(client: ApiClient, input: MemberCreateInput): Promise<MemberCreateReply> {
    const { data, error } = await safe(client.members.create(input));

    if (error === null) return { kind: "created", member: memberSchema.parse(data) };

    if (isDefinedError(error) && error.code === "MEMBER_NAME_TAKEN") {
      return { kind: "taken", existing: memberSchema.parse(error.data.member) };
    }

    if (isDefinedError(error) && error.code === "SIMILAR_MEMBERS") {
      return { kind: "similar", suggestions: error.data.suggestions.map((suggestion) => memberSchema.parse(suggestion)) };
    }

    throw error;
  }
}
