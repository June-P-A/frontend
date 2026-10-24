import { BanknoteIcon, CreditCardIcon, LandmarkIcon, SmartphoneIcon } from "lucide-react";
import type { ReactNode } from "react";

import { Amount, TypeBadge } from "@/components/atoms";
import { Card } from "@/components/ui";
import { cn } from "@/lib/utils";
import { subtractMoney, type Card as DebitCard, type MoneySource } from "@/lib/finance";

const ICONS = { bank: LandmarkIcon, ewallet: SmartphoneIcon, cash: BanknoteIcon } as const;

type SourceCardProps = {
  source: MoneySource;
  cards: DebitCard[];
  /** Compact cards (dashboard) skip the description and card list. */
  compact?: boolean;
  headerAction?: ReactNode;
  footer?: ReactNode;
};

export function SourceCard({ source, cards, compact = false, headerAction, footer }: SourceCardProps) {
  const Icon = ICONS[source.source_type];
  const change = subtractMoney(source.current_balance, source.opening_balance);

  return (
    <Card className={cn("gap-4 p-4", !source.is_active && "opacity-70")}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-md border bg-muted">
            <Icon className="size-4" aria-hidden />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="truncate text-sm font-semibold">{source.name}</h3>
              <TypeBadge kind="source" value={source.source_type} />
            </div>
            {!source.is_active && <p className="text-xs text-muted-foreground">Inactive</p>}
          </div>
        </div>
        {headerAction}
      </div>

      {!compact && source.description && (
        <p className="line-clamp-2 text-xs text-muted-foreground">{source.description}</p>
      )}

      <div className="grid grid-cols-2 gap-3 rounded-md border bg-muted/50 p-3">
        <div>
          <span className="block text-[10px] uppercase tracking-wider text-muted-foreground">Opening</span>
          <Amount value={source.opening_balance} className="text-xs text-muted-foreground" />
        </div>
        <div className="text-right">
          <span className="block text-[10px] uppercase tracking-wider text-muted-foreground">Current balance</span>
          <Amount value={source.current_balance} className="text-base font-semibold" />
          <div className="text-[10px]">
            <Amount value={change} tone="auto" />
          </div>
        </div>
      </div>

      {!compact && source.source_type !== "cash" && (
        <div className="flex flex-col gap-2">
          <span className="flex items-center gap-1 text-xs font-medium text-muted-foreground">
            <CreditCardIcon className="size-3.5" aria-hidden /> Linked cards ({cards.length})
          </span>
          {cards.length > 0 && (
            <div className="grid grid-cols-2 gap-2">
              {cards.map((card) => (
                <div key={card.id} className="truncate rounded-md border bg-muted/50 px-2 py-1.5">
                  <div className="truncate text-[11px] font-medium">{card.card_name}</div>
                  <div className="font-mono text-[10px] text-muted-foreground">
                    {card.last_four_digits ? `•••• ${card.last_four_digits}` : "No number"}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {compact && (
        <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
          <CreditCardIcon className="size-3.5" aria-hidden />
          {cards.length === 1 ? "1 linked card" : `${cards.length} linked cards`}
        </span>
      )}

      {footer && <div className="flex items-center justify-between gap-2 border-t pt-3">{footer}</div>}
    </Card>
  );
}
