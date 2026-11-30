import type { ReactNode } from "react";

import { HydrationBoundary } from "@tanstack/react-query";
import { cookies } from "next/headers";

import { CurrentMemberCookie } from "../../features/current-member";
import "../styles/globals.css";
import { CurrentMemberPrefetch } from "../lib/current-member-prefetch";
import { AppShell } from "./app-shell";
import { CurrentMemberGate } from "./current-member-gate";
import { QueryProvider } from "./query-provider";

export async function RootLayout({ children }: { children: ReactNode }) {
  const { memberId, state } = await CurrentMemberPrefetch.run(CurrentMemberCookie.read(await cookies()));
  return (
    <html lang="en">
      <body className="bg-background text-foreground min-h-screen antialiased">
        <QueryProvider>
          <HydrationBoundary state={state}>
            <CurrentMemberGate memberId={memberId}>
              <AppShell>{children}</AppShell>
            </CurrentMemberGate>
          </HydrationBoundary>
        </QueryProvider>
      </body>
    </html>
  );
}
