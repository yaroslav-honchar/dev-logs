"use client";

import type { ReactNode } from "react";

import { CalendarCheckIcon, ListTodoIcon, PlusIcon, UserIcon, UsersIcon, UserXIcon } from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";

import { TaskViews } from "../../../entities/task";
import { TaskCreateButton } from "../../../features/task-create";
import { cn } from "../../../shared/lib";
import { Sheet, SheetContent, SheetTitle } from "../../../shared/ui/sheet";
import { APP_SIDEBAR_ITEM_ACCENTS } from "../config/app-sidebar.accents";
import { APP_SIDEBAR_WIDE_QUERY } from "../config/app-sidebar.constants";
import { type SidebarItemId, SidebarItems } from "../model";

const ITEM_ICONS = {
  "all-tasks": ListTodoIcon,
  "my-tasks": UserIcon,
  "unassigned": UserXIcon,
  "daily-plan": CalendarCheckIcon,
  "members": UsersIcon,
} as const satisfies Record<SidebarItemId, typeof ListTodoIcon>;

type AppSidebarProps = {
  // The current member and the way to change them, at the bottom.
  footer: ReactNode;
  // The sheet below 768 px; the toolbar's button opens it.
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
};

// From 768 px up the sidebar is a column; below it, the same content is a sheet (a dialog: focus stays inside, Escape
// closes it). No counts: they would need a request per item.
export const AppSidebar = ({ footer, isOpen, onOpenChange }: AppSidebarProps) => {
  // The listener is set once; it calls the latest callback, so an inline lambda does not re-subscribe it.
  const latestOnOpenChange = useRef(onOpenChange);

  useEffect(() => {
    latestOnOpenChange.current = onOpenChange;
  }, [onOpenChange]);
  useEffect(() => {
    const query = window.matchMedia(APP_SIDEBAR_WIDE_QUERY);

    const closeWhenWide = (event: MediaQueryListEvent) => {
      if (event.matches) latestOnOpenChange.current(false);
    };

    query.addEventListener("change", closeWhenWide);
    return () => query.removeEventListener("change", closeWhenWide);
  }, []);

  return (
    <>
      <aside className="bg-sidebar hidden w-64 shrink-0 border-r md:sticky md:top-0 md:flex md:h-screen">
        <SidebarContent footer={footer} onNavigate={() => undefined} />
      </aside>
      <Sheet open={isOpen} onOpenChange={onOpenChange}>
        <SheetContent side="left" aria-describedby={undefined} className="bg-sidebar w-64 max-w-[85vw] gap-0 p-0 sm:max-w-64">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <SidebarContent footer={footer} onNavigate={() => onOpenChange(false)} />
        </SheetContent>
      </Sheet>
    </>
  );
};

const SidebarContent = ({ footer, onNavigate }: { footer: ReactNode; onNavigate: () => void }) => {
  return (
    <div className="flex min-h-0 w-full flex-1 flex-col gap-4 overflow-y-auto p-3 pt-4">
      <TaskCreateButton
        label="Add task"
        variant="ghost"
        icon={(
          <span className="bg-mac-red-ink grid size-5 shrink-0 place-items-center rounded-full text-white">
            <PlusIcon aria-hidden="true" strokeWidth={3} className="size-3.5" />
          </span>
        )}
        className="text-mac-red-text hover:bg-sidebar-selected/60 hover:text-mac-red-text type-heading h-8 w-full justify-start gap-2 px-2 font-semibold"
      />
      <SidebarNavigation onNavigate={onNavigate} />
      <div className="mt-auto border-t pt-3">{footer}</div>
    </div>
  );
};

// The current item is told by `aria-current`, a fill and a heavier weight, not by colour.
const SidebarNavigation = ({ onNavigate }: { onNavigate: () => void }) => {
  const pathname = usePathname();
  const params = useSearchParams();

  const searchParams = new URLSearchParams(params?.toString());
  const current = SidebarItems.current(pathname ?? "", searchParams);

  return (
    <nav aria-label="Main">
      <ul className="flex flex-col gap-0.5">
        {SidebarItems.items(TaskViews.read(searchParams)).map((item) => {
          const Icon = ITEM_ICONS[item.id];
          const isCurrent = item.id === current;

          return (
            <li key={item.id}>
              <Link
                href={item.href}
                aria-current={isCurrent ? "page" : undefined}
                onClick={onNavigate}
                className={cn(
                  "type-body hover:bg-sidebar-selected/60 flex h-8 items-center gap-2 rounded-md px-2",
                  isCurrent && "bg-sidebar-selected font-semibold",
                )}
              >
                <Icon aria-hidden="true" className={cn("size-4 shrink-0", APP_SIDEBAR_ITEM_ACCENTS[item.id])} />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
};
