import type { ReactNode } from "react";

import { Amount, TypeBadge } from "@/components/atoms";
import { Card } from "@/components/ui";
import { cn } from "@/lib/utils";
import type { Category, CategoryTotal } from "@/lib/finance";

type CategoryItemProps = {
  category: Category;
  /** This month's completed total for the category, if any. */
  total?: CategoryTotal;
  action?: ReactNode;
};

export function CategoryItem({ category, total, action }: CategoryItemProps) {
  const income = category.category_type === "income";
  return (
    <Card className={cn("gap-2 p-3.5", !category.is_active && "opacity-70")}>
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className={cn("size-2 shrink-0 rounded-full", income ? "bg-emerald-500" : "bg-foreground/80")} />
          <span className="truncate text-xs font-semibold">{category.name}</span>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <TypeBadge kind="category" value={category.category_type} />
          {action}
        </div>
      </div>
      <p className="line-clamp-2 min-h-8 text-[11px] text-muted-foreground">
        {category.description ?? (category.is_active ? "No description" : "Inactive")}
      </p>
      <div className="flex items-center justify-between border-t pt-1.5 text-[11px]">
        <span className="font-mono text-muted-foreground">
          {total ? `${total.count} this month` : "None this month"}
        </span>
        {total && (
          <Amount
            value={income ? total.total : `-${total.total}`}
            tone="auto"
            className={cn("font-medium", !income && "text-foreground")}
          />
        )}
      </div>
    </Card>
  );
}
