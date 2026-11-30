"use client";

import { MemberChooser } from "./member-chooser";

// The first screen of a browser without a member: no sidebar, just the question in a panel.
export const WhoAreYou = () => {
  return (
    <main className="flex min-h-screen w-full items-center justify-center px-4 py-8">
      <div className="bg-popover text-popover-foreground shadow-menu flex w-full max-w-[420px] flex-col gap-4 rounded-xl border p-6">
        <div className="flex flex-col gap-2">
          <span
            aria-hidden="true"
            className="bg-primary text-primary-foreground type-title-2 flex size-10 items-center justify-center rounded-[10px] font-semibold"
          >
            D
          </span>
          <h1 className="type-title-2 font-semibold">Who are you?</h1>
          <p className="text-muted-foreground type-body">Tell the app who you are before you start. You can change it later.</p>
        </div>
        <MemberChooser />
      </div>
    </main>
  );
};
