import type { ReactNode } from "react";

import { HydrationBoundary } from "@tanstack/react-query";
import { cookies } from "next/headers";

import { CurrentMemberCookie } from "../../features/current-member";
import { CurrentMemberPrefetch } from "../lib/current-member-prefetch";
import { AppShell } from "./app-shell";
import { CurrentMemberGate } from "./current-member-gate";

type CurrentMemberBoundaryProps = {
  children: ReactNode;
};

export const CurrentMemberBoundary = async ({ children }: CurrentMemberBoundaryProps) => {
  const { memberId, state } = await CurrentMemberPrefetch.run(CurrentMemberCookie.read(await cookies()));

  return (
    <HydrationBoundary state={state}>
      <CurrentMemberGate memberId={memberId}>
        <AppShell>{children}</AppShell>
      </CurrentMemberGate>
    </HydrationBoundary>
  );
};
