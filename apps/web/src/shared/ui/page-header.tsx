import type { ReactNode } from "react";

import * as React from "react";

import { cn } from "@/shared/lib/cn";

// The page heading takes focus when a modal that an address opened is closed.
const PAGE_HEADING_ID = "page-heading";

// The content column of a screen next to the sidebar, under the window toolbar.
const PageContent = ({ className, ...props }: React.ComponentProps<"main">) => {
  return (
    <main
      data-slot="page-content"
      className={cn("flex min-h-[calc(100dvh-52px)] w-full flex-col gap-3 px-4 pb-10 md:px-6", className)}
      {...props}
    />
  );
};

type PageHeaderProps = {
  title: string;
  // Trailing, right-aligned: the page's search and options.
  actions?: ReactNode;
  // Under the title: the chips of the options that differ from the defaults.
  children?: ReactNode;
};

const PageHeader = ({ title, actions, children }: PageHeaderProps) => {
  return (
    <header data-slot="page-header" className="flex flex-col gap-3">
      <div className="flex min-h-[68px] flex-wrap items-center justify-between gap-x-3 gap-y-2 py-2">
        <h1 id={PAGE_HEADING_ID} tabIndex={-1} className="type-page-title wrap-anywhere outline-none">{title}</h1>
        {actions !== undefined && <div className="flex flex-wrap items-center justify-end gap-2">{actions}</div>}
      </div>
      {children}
    </header>
  );
};

export { PAGE_HEADING_ID, PageContent, PageHeader };
