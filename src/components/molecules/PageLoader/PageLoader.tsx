"use client";

import { useEffect, useState } from "react";

import { LottieLoader } from "@/components/atoms";
import { cn } from "@/lib/utils";

/** How long a load may take before it is worth saying why: after a quiet spell the server has to start first. */
const SLOW_AFTER_MS = 4_000;

type PageLoaderProps = {
  label?: string;
};

/** Full-section loading state: the fallback while a page's data streams in. */
export function PageLoader({ label = "Loading your finances…" }: Readonly<PageLoaderProps>) {
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), SLOW_AFTER_MS);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 px-6">
      <LottieLoader label={label} size="lg" />
      <p
        aria-live="polite"
        className={cn(
          "min-h-8 max-w-xs text-center text-xs text-muted-foreground transition-opacity duration-500 motion-reduce:transition-none",
          slow ? "opacity-100" : "opacity-0",
        )}
      >
        {slow && "Waking up June's server. This takes a few seconds after a quiet spell."}
      </p>
    </div>
  );
}
