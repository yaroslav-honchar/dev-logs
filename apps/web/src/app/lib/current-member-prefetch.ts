import { type DehydratedState, dehydrate, QueryClient } from "@tanstack/react-query";

import { memberKeys } from "../../entities/member";
import { callApi } from "../../shared/api";

export type CurrentMemberPrefetched = {
  readonly memberId: string | undefined;
  readonly state: DehydratedState;
};

// Loads the remembered member on the server into a per-request cache under the key `useMember` reads, so the first
// HTML already holds the page. A member the API does not know is treated as nobody chosen; any other failure leaves
// the cache empty and the client asks again (and shows its retry).
export class CurrentMemberPrefetch {
  static async run(rememberedId: string | undefined): Promise<CurrentMemberPrefetched> {
    const queryClient = new QueryClient();

    if (rememberedId === undefined) return { memberId: undefined, state: dehydrate(queryClient) };
    const result = await callApi((client) => client.members.get({ params: { id: rememberedId } }));

    if (result.ok) queryClient.setQueryData(memberKeys.detail(rememberedId), result.data);
    const isUnknown = !result.ok && result.error.code === "NOT_FOUND";

    return { memberId: isUnknown ? undefined : rememberedId, state: dehydrate(queryClient) };
  }
}
