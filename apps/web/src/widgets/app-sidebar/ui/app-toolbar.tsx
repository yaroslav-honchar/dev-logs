"use client";

import { PanelLeftIcon } from "lucide-react";
import { usePathname, useSearchParams } from "next/navigation";

import { Button } from "../../../shared/ui/button";
import { APP_SIDEBAR_BREADCRUMB_ROOT } from "../config/app-sidebar.constants";
import { SidebarItems } from "../model";

type AppToolbarProps = {
  onOpenNavigation: () => void;
};

// The window toolbar above the page head: the breadcrumbs, and below 768 px the button that opens the sidebar.
export const AppToolbar = ({ onOpenNavigation }: AppToolbarProps) => {
  const pathname = usePathname();
  const params = useSearchParams();

  const page = SidebarItems.breadcrumb(pathname ?? "", new URLSearchParams(params?.toString()));

  return (
    <div className="bg-background sticky top-0 z-20 flex h-[52px] items-center gap-2 px-4 md:px-6">
      <Button type="button" variant="ghost" size="icon" aria-label="Open navigation" className="-ml-2 md:hidden" onClick={onOpenNavigation}>
        <PanelLeftIcon aria-hidden="true" />
      </Button>
      <nav aria-label="Breadcrumb">
        <ol className="text-muted-foreground type-body flex items-center gap-1.5">
          <li>{APP_SIDEBAR_BREADCRUMB_ROOT}</li>
          <li aria-hidden="true">/</li>
          <li aria-current="page">{page}</li>
        </ol>
      </nav>
    </div>
  );
};
