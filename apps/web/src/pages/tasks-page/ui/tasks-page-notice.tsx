import type { Task } from "@packages/contract";

import Link from "next/link";

// A saved task the active filters do not show; its live-region parent announces it.
export function TasksPageHiddenNotice({ task }: { task: Task }) {
  return (
    <p className="bg-card text-card-foreground rounded-lg border px-4 py-3 text-sm">
      Task created. The current filters hide it.
      {" "}
      <Link href={`/tasks/${task.id}`} className="underline underline-offset-4">Open the task</Link>
    </p>
  );
}
