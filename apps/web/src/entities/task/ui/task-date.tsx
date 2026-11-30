"use client";

import { useSyncExternalStore } from "react";

import { TaskFormat } from "../lib";

const subscribeNever = () => () => {};

// The server and the hydrating browser print UTC (equal text, no hydration error); then the browser's own zone shows.
export function TaskDate({ iso }: { iso: string }) {
  const text = useSyncExternalStore(
    subscribeNever,
    () => TaskFormat.localDate(iso),
    () => TaskFormat.date(iso),
  );
  return <time dateTime={iso}>{text}</time>;
}
