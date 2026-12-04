import { Badge } from "@/components/ui";
import { cn } from "@/lib/utils";
import { STATUS_LABELS, type TransactionStatus } from "@/lib/finance";

const STYLES: Record<TransactionStatus, string> = {
  completed: "bg-muted text-foreground/80",
  pending: "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300",
  cancelled: "bg-background text-muted-foreground line-through",
};

export function StatusBadge({ status }: { status: TransactionStatus }) {
  return (
    <Badge variant="outline" className={cn("font-mono text-[10px] uppercase", STYLES[status])}>
      {STATUS_LABELS[status]}
    </Badge>
  );
}
