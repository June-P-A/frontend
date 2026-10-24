import { CircleAlertIcon, RotateCwIcon } from "lucide-react";

import { Alert, AlertAction, AlertDescription, AlertTitle, Button } from "@/components/ui";

type ErrorStateProps = {
  title?: string;
  message: string;
  onRetry?: () => void;
  retrying?: boolean;
};

/** Inline, user-safe error message with an optional retry button. */
export function ErrorState({ title = "Couldn't load this section", message, onRetry, retrying }: ErrorStateProps) {
  return (
    <Alert>
      <CircleAlertIcon />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>{message}</AlertDescription>
      {onRetry && (
        <AlertAction>
          <Button size="sm" variant="outline" onClick={onRetry} disabled={retrying}>
            <RotateCwIcon data-icon="inline-start" className={retrying ? "animate-spin" : undefined} />
            Try again
          </Button>
        </AlertAction>
      )}
    </Alert>
  );
}
