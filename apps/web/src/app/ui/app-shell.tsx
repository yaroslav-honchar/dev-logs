import type { ReactNode } from "react";

import Link from "next/link";

import { CurrentMemberBar } from "../../widgets/member-identity";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <>
      <header className="border-b">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3 px-6 py-3">
          <nav aria-label="Main" className="flex items-center gap-4">
            <Link href="/" className="font-semibold">DevLog</Link>
            <Link href="/members" className="text-muted-foreground hover:text-foreground">Members</Link>
          </nav>
          <CurrentMemberBar />
        </div>
      </header>
      {children}
    </>
  );
}
