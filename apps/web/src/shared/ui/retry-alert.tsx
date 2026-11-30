import { Alert, AlertDescription, AlertTitle } from "./alert";
import { Button } from "./button";

interface RetryAlertProps {
  message: string;
  isRetrying: boolean;
  onRetry: () => void;
}

export function RetryAlert({ message, isRetrying, onRetry }: RetryAlertProps) {
  return (
    <Alert variant="destructive">
      <AlertTitle>Something went wrong</AlertTitle>
      <AlertDescription>
        <p>{message}</p>
        <Button type="button" variant="outline" size="sm" className="mt-2" disabled={isRetrying} onClick={onRetry}>
          {isRetrying ? "Retrying…" : "Retry"}
        </Button>
      </AlertDescription>
    </Alert>
  );
}
