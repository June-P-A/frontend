import { Badge } from "@/components/ui";
import { cn } from "@/lib/utils";
import { SOURCE_TYPE_LABELS, type CategoryType, type SourceType } from "@/lib/finance";

type TypeBadgeProps =
  | { kind: "source"; value: SourceType }
  | { kind: "category"; value: CategoryType };

/** Small uppercase label for a money source type or a category type. */
export function TypeBadge(props: TypeBadgeProps) {
  const income = props.kind === "category" && props.value === "income";
  const label = props.kind === "source" ? SOURCE_TYPE_LABELS[props.value] : props.value;
  return (
    <Badge
      variant="outline"
      className={cn(
        "font-mono text-[10px] uppercase",
        income
          ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300"
          : "bg-muted text-muted-foreground",
      )}
    >
      {label}
    </Badge>
  );
}
