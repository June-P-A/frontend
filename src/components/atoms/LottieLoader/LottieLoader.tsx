"use client";

import { DotLottieReact } from "@lottiefiles/dotlottie-react";
import { useSyncExternalStore } from "react";

import { Spinner } from "@/components/ui";
import { cn } from "@/lib/utils";

const SIZES = { sm: "size-8", md: "size-16", lg: "size-24" } as const;
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

function subscribe(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

type LottieLoaderProps = {
  label?: string;
  size?: keyof typeof SIZES;
  className?: string;
};

/** Animated loading indicator; falls back to a static spinner when motion is reduced. */
export function LottieLoader({ label = "Loading", size = "md", className }: LottieLoaderProps) {
  const reducedMotion = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(REDUCED_MOTION).matches,
    () => false,
  );

  return (
    <div role="status" aria-live="polite" className={cn("flex flex-col items-center gap-2", className)}>
      {reducedMotion ? (
        <Spinner className="size-6 text-muted-foreground" />
      ) : (
        <DotLottieReact src="/animations/loading.json" loop autoplay className={SIZES[size]} />
      )}
      <span className="text-xs text-muted-foreground">{label}</span>
    </div>
  );
}
