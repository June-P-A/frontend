import { Badge } from "@/components/ui";
import { cn } from "@/lib/utils";
import { STATUS_LABELS, type TransactionStatus } from "@/lib/finance";

const STYLES: Record<TransactionStatus, string> = {
  completed: "border-zinc-200 bg-zinc-50 text-zinc-700",
  pending: "border-amber-200 bg-amber-50 text-amber-700",
  cancelled: "border-zinc-200 bg-white text-zinc-400 line-through",
};

export function StatusBadge({ status }: { status: TransactionStatus }) {
  return (
    <Badge variant="outline" className={cn("font-mono text-[10px] uppercase", STYLES[status])}>
      {STATUS_LABELS[status]}
    </Badge>
  );
}
