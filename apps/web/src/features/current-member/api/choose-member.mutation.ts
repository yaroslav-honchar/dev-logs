"use client";

import type { Member } from "@packages/contract";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { memberKeys } from "../../../entities/member";
import { BffRequestError } from "../../../shared/bff";
import { chooseMemberAction } from "./current-member.action";

// The cookie is set by the Server Action; the refresh makes the server render the layout with the new choice.
// `isPending` lasts until that render has arrived, so the caller keeps its UI until the new member is shown.
export const useChooseMember = () => {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [isRefreshing, startRefresh] = useTransition();
  const mutation = useMutation({
    mutationFn: async (member: Member) => {
      const result = await chooseMemberAction(member.id);

      if (!result.ok) throw new BffRequestError(result.error);
      return member;
    },
    onSuccess: (member) => {
      queryClient.setQueryData(memberKeys.detail(member.id), member);
      startRefresh(() => router.refresh());
    },
  });

  return {
    choose: mutation.mutate,
    isPending: mutation.isPending || isRefreshing,
    isError: mutation.isError,
    error: mutation.error,
  };
};
