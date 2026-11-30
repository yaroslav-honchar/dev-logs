import type { Task, TaskPage } from "@packages/contract";

// What a column shows of the pages it has loaded so far. The count is the API's full number for the column's options
// (every page carries it), not the number of cards.
export class TaskColumn {
  // Pages come one after the other; a task added meanwhile can shift one onto the next page, so repeats are dropped.
  static tasks(pages: readonly TaskPage[]): Task[] {
    return [...new Map(pages.flatMap((page) => page.data).map((task) => [task.id, task])).values()];
  }

  static count(pages: readonly TaskPage[]): number {
    return pages.at(-1)?.meta.itemCount ?? 0;
  }

  static remaining(pages: readonly TaskPage[]): number {
    return Math.max(TaskColumn.count(pages) - TaskColumn.tasks(pages).length, 0);
  }
}
