import { LottieLoader } from "@/components";

export default function FinanceLoading() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <LottieLoader label="Loading your finances…" size="lg" />
    </div>
  );
}
