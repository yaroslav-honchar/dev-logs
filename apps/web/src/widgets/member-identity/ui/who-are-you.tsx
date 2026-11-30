"use client";

import { MemberChooser } from "./member-chooser";

export function WhoAreYou() {
  return (
    <main className="mx-auto flex max-w-xl flex-col gap-4 p-6">
      <h1 className="text-xl font-semibold">Who are you?</h1>
      <p className="text-muted-foreground">Tell the app who you are before you start. You can change it later.</p>
      <MemberChooser />
    </main>
  );
}
