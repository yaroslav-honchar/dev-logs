"use client";

import { useSyncExternalStore } from "react";

import { TaskFormat } from "../lib";

const subscribeNever = () => () => {};

// The server and the hydrating browser print UTC (equal text, no hydration error); then the browser's own zone shows.
// `withTime` adds the time of day (the last change of a task).
export function TaskDate({ iso, withTime = false }: { iso: string; withTime?: boolean }) {
  const text = useSyncExternalStore(
    subscribeNever,
    () => (withTime ? TaskFormat.localDateTime(iso) : TaskFormat.localDate(iso)),
    () => (withTime ? TaskFormat.dateTime(iso) : TaskFormat.date(iso)),
  );
  return <time dateTime={iso}>{text}</time>;
}
