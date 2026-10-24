"use client";

import { CircleAlertIcon, RotateCwIcon } from "lucide-react";
import { useEffect, useTransition } from "react";

import {
  Button,
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components";

/** Shown when a finance page fails to load. Server error details never reach the browser. */
export default function FinanceError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  const [retrying, startRetry] = useTransition();

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <Empty className="min-h-[60vh]">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <CircleAlertIcon />
        </EmptyMedia>
        <EmptyTitle>We couldn&apos;t load this page</EmptyTitle>
        <EmptyDescription>
          The finance service may be unavailable right now. Check that it is running and try again.
          {error.digest && <span className="mt-2 block font-mono text-[11px]">Reference: {error.digest}</span>}
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button onClick={() => startRetry(retry)} disabled={retrying}>
          <RotateCwIcon data-icon="inline-start" className={retrying ? "animate-spin" : undefined} />
          Try again
        </Button>
      </EmptyContent>
    </Empty>
  );
}
