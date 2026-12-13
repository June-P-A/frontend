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

// After a quiet spell the server has to start before it answers, and the first load can run out of time while
// it does. One quiet retry usually lands on the started server, so it is tried once by itself; never more than
// once in a while, so a server that is really down doesn't make the page reload forever.
const AUTO_RETRY_KEY = "june:finance-auto-retry";
const AUTO_RETRY_AFTER_MS = 3_000;
const AUTO_RETRY_EVERY_MS = 30_000;

function mayRetryByItself(): boolean {
  try {
    const last = Number(sessionStorage.getItem(AUTO_RETRY_KEY) ?? 0);
    if (Date.now() - last < AUTO_RETRY_EVERY_MS) return false;
    sessionStorage.setItem(AUTO_RETRY_KEY, String(Date.now()));
    return true;
  } catch {
    return false; // storage blocked: leave it to the button
  }
}

/** Shown when a finance page fails to load. Server error details never reach the browser. */
export default function FinanceError({ error, retry }: Readonly<{ error: Error & { digest?: string }; retry: () => void }>) {
  const [retrying, startRetry] = useTransition();

  useEffect(() => {
    console.error(error);
  }, [error]);

  useEffect(() => {
    if (!mayRetryByItself()) return;
    const timer = setTimeout(() => startRetry(retry), AUTO_RETRY_AFTER_MS);
    return () => clearTimeout(timer);
  }, [retry]);

  return (
    <Empty className="min-h-[60vh]">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <CircleAlertIcon />
        </EmptyMedia>
        <EmptyTitle>We couldn&apos;t load this page</EmptyTitle>
        <EmptyDescription>
          June&apos;s server didn&apos;t answer in time. It may still be starting up, so trying again usually works.
          {error.digest && <span className="mt-2 block font-mono text-[11px]">Reference: {error.digest}</span>}
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button onClick={() => startRetry(retry)} disabled={retrying} aria-live="polite">
          <RotateCwIcon data-icon="inline-start" className={retrying ? "animate-spin motion-reduce:animate-none" : undefined} />
          {retrying ? "Trying again…" : "Try again"}
        </Button>
      </EmptyContent>
    </Empty>
  );
}
