"use client";

import type { Member } from "@packages/contract";
import type { ReactNode } from "react";

import { createContext, use } from "react";

const CurrentMemberContext = createContext<Member | undefined>(undefined);

type CurrentMemberProviderProps = {
  member: Member;
  children: ReactNode;
};

export const CurrentMemberProvider = ({ member, children }: CurrentMemberProviderProps) => {
  return <CurrentMemberContext value={member}>{children}</CurrentMemberContext>;
};

export const useCurrentMember = (): Member => {
  const member = use(CurrentMemberContext);

  if (member === undefined) throw new Error("useCurrentMember is used outside the current member gate");
  return member;
};
