import type { MemberCreateRequest } from "@packages/contract";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { memberKeys } from "../../../entities/member";
import { MemberCreateOutcomes } from "../model/member-create-outcome";
import { createMemberAction } from "./member-create.action";

export const useCreateMember = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (request: MemberCreateRequest) => MemberCreateOutcomes.from(await createMemberAction(request)),
    onSuccess: (outcome) => {
      if (outcome.kind === "created") return queryClient.invalidateQueries({ queryKey: memberKeys.all });
    },
  });
};
