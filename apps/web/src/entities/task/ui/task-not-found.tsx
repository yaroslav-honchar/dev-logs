import Link from "next/link";

import { Button } from "../../../shared/ui/button";

export function TaskNotFound() {
  return (
    <div className="flex flex-col items-start gap-3">
      <h1 className="text-xl font-semibold">Task not found</h1>
      <p className="text-muted-foreground">This task does not exist. It may have been deleted, or the address is not right.</p>
      <Button asChild variant="outline"><Link href="/">Back to the task list</Link></Button>
    </div>
  );
}
