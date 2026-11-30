"use client";

import type { ReactNode } from "react";

import { useState } from "react";

import { AppSidebar, AppToolbar } from "../../widgets/app-sidebar";
import { CurrentMemberBar } from "../../widgets/member-identity";

type AppShellProps = {
  children: ReactNode;
};

// Every screen after "who are you": the sidebar, and the content column with the window toolbar over each page's head.
// The toolbar's button opens the sidebar's sheet below 768 px, so the open state lives here.
export const AppShell = ({ children }: AppShellProps) => {
  const [isNavigationOpen, setIsNavigationOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <AppSidebar footer={<CurrentMemberBar />} isOpen={isNavigationOpen} onOpenChange={setIsNavigationOpen} />
      <div className="min-w-0 flex-1">
        <AppToolbar onOpenNavigation={() => setIsNavigationOpen(true)} />
        {children}
      </div>
    </div>
  );
};
