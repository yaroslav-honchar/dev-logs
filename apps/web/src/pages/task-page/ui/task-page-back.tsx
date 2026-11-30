import Link from "next/link";

import { TASK_PAGE_LIST_PATH } from "../config/task-page.constants";

export function TaskPageBack() {
  return <Link href={TASK_PAGE_LIST_PATH} className="text-muted-foreground hover:text-foreground w-fit text-sm">← All tasks</Link>;
}
