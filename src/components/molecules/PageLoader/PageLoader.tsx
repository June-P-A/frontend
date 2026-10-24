import { LottieLoader } from "@/components/atoms";

/** Full-section loading state: the fallback while a finance page's data streams in. */
export function PageLoader() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <LottieLoader label="Loading your finances…" size="lg" />
    </div>
  );
}
