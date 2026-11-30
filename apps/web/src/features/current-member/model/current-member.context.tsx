"use client";

import type { Member } from "@packages/contract";
import type { ReactNode } from "react";

import { createContext, use } from "react";

const CurrentMemberContext = createContext<Member | undefined>(undefined);

export function CurrentMemberProvider({ member, children }: { member: Member; children: ReactNode }) {
  return <CurrentMemberContext value={member}>{children}</CurrentMemberContext>;
}

export function useCurrentMember(): Member {
  const member = use(CurrentMemberContext);
  if (member === undefined) throw new Error("useCurrentMember is used outside the current member gate");
  return member;
}
