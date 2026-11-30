import { FileQuestionIcon } from "lucide-react";
import Link from "next/link";

import { Button } from "../../../shared/ui/button";
import { EmptyState } from "../../../shared/ui/empty-state";
import { PageContent } from "../../../shared/ui/page-header";

// Any address the app does not have, among them the task page of 0003 (`/tasks/<id>`).
export const NotFoundPage = () => {
  return (
    <PageContent>
      <EmptyState as="h1" icon={<FileQuestionIcon />} title="Page not found" description="This address does not exist in DevLog.">
        <Button asChild variant="secondary"><Link href="/">Go to the tasks</Link></Button>
      </EmptyState>
    </PageContent>
  );
};
