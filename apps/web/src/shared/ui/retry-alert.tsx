import { TriangleAlertIcon } from "lucide-react";

import { Button } from "./button";
import { EmptyState } from "./empty-state";

type RetryAlertProps = {
  message: string;
  isRetrying: boolean;
  onRetry: () => void;
  title?: string;
};

// A failed read: an orange triangle, the fixed message and a way to ask again without reloading the page.
export const RetryAlert = ({ message, isRetrying, onRetry, title = "Something went wrong" }: RetryAlertProps) => {
  return (
    <div role="alert">
      <EmptyState icon={<TriangleAlertIcon className="text-mac-orange-ink" />} title={title} description={message}>
        <Button type="button" variant="secondary" disabled={isRetrying} onClick={onRetry}>
          {isRetrying ? "Trying…" : "Try again"}
        </Button>
      </EmptyState>
    </div>
  );
};
