import { LandmarkIcon } from "lucide-react";
import type { ReactNode } from "react";

import { Card } from "@/components/ui";
import { cn } from "@/lib/utils";
import { formatExpiry, type Card as DebitCard } from "@/lib/finance";

type DebitCardItemProps = {
  card: DebitCard;
  sourceName: string;
  action?: ReactNode;
};

export function DebitCardItem({ card, sourceName, action }: DebitCardItemProps) {
  const expiry = formatExpiry(card.expiry_month, card.expiry_year);
  return (
    <Card className={cn("gap-3 p-4", !card.is_active && "opacity-70")}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold">{card.card_name}</div>
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <LandmarkIcon className="size-3.5" aria-hidden /> {sourceName}
          </p>
        </div>
        {action}
      </div>
      <div className="flex items-end justify-between gap-2 border-t pt-2 text-xs">
        <span className="line-clamp-1 text-muted-foreground">{card.description ?? "No description"}</span>
        <div className="shrink-0 text-right font-mono">
          <div className="font-semibold">{card.last_four_digits ? `•••• ${card.last_four_digits}` : "••••"}</div>
          {expiry && <div className="text-[11px] text-muted-foreground">Exp {expiry}</div>}
        </div>
      </div>
    </Card>
  );
}
