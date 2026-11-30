"use client";

import { useRouter, useSearchParams } from "next/navigation";

import { type MemberListOptions, MemberListOptionsCodec } from "../../../entities/member";
import { MEMBERS_PAGE_PATH } from "../config/members-page.constants";

// The list options live in the address, so a reload, a shared link and the back button keep them.
export const useMemberListOptions = () => {
  const params = useSearchParams();
  const router = useRouter();

  const options = MemberListOptionsCodec.read(new URLSearchParams(params?.toString()));

  const setOptions = (next: MemberListOptions) => {
    const query = MemberListOptionsCodec.write(next).toString();

    router.push(query === "" ? MEMBERS_PAGE_PATH : `${MEMBERS_PAGE_PATH}?${query}`);
  };

  return [options, setOptions] as const;
};
