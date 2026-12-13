import { BanknoteIcon, ChevronRightIcon, LandmarkIcon, SmartphoneIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { Amount, TypeBadge } from "@/components/atoms";
import { Card } from "@/components/ui";
import { cn } from "@/lib/utils";
import { subtractMoney, type MoneySource } from "@/lib/finance";
import { AccountNumber } from "../AccountNumber";

const ICONS = { bank: LandmarkIcon, ewallet: SmartphoneIcon, cash: BanknoteIcon } as const;

type SourceCardProps = {
  source: MoneySource;
  /** Compact cards (dashboard) skip the description and the branch. */
  compact?: boolean;
  headerAction?: ReactNode;
  footer?: ReactNode;
  /** Makes the whole card open this link, e.g. the source's statement. Its buttons keep doing their own thing. */
  href?: string;
};

export function SourceCard({ source, compact = false, headerAction, footer, href }: Readonly<SourceCardProps>) {
  const Icon = ICONS[source.source_type];
  const change = subtractMoney(source.current_balance, source.opening_balance);

  return (
    <Card
      className={cn(
        "gap-4 p-4",
        !source.is_active && "opacity-70",
        href &&
          "relative cursor-pointer transition-[translate,box-shadow] duration-200 hover:-translate-y-px hover:shadow-md hover:ring-foreground/20 has-[[data-card-link]:focus-visible]:ring-2 has-[[data-card-link]:focus-visible]:ring-ring motion-reduce:transition-none motion-reduce:hover:translate-y-0",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-md border bg-muted">
            <Icon className="size-4" aria-hidden />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="truncate text-sm font-semibold">
                {href ? (
                  // Stretched over the card, so a click anywhere on it opens the link: one link for keyboards
                  // and screen readers, and the controls on the card sit above it (`relative z-10`).
                  <Link href={href} data-card-link className="outline-none after:absolute after:inset-0">
                    {source.name}
                  </Link>
                ) : (
                  source.name
                )}
              </h3>
              <TypeBadge kind="source" value={source.source_type} />
              {href && (
                <ChevronRightIcon
                  aria-hidden
                  className="size-3.5 shrink-0 text-muted-foreground transition-transform group-hover/card:translate-x-0.5 group-hover/card:text-foreground motion-reduce:transition-none"
                />
              )}
            </div>
            {!source.is_active && <p className="text-xs text-muted-foreground">Inactive</p>}
          </div>
        </div>
        {headerAction && <div className="relative z-10">{headerAction}</div>}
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

      {source.source_type !== "cash" && (source.bank_name || source.account_number_masked) && (
        <dl className="grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-1 text-xs">
          {source.bank_name && (
            <>
              <dt className="text-muted-foreground">Bank</dt>
              <dd className="truncate">
                {source.bank_name}
                {!compact && source.branch && <span className="text-muted-foreground"> · {source.branch}</span>}
              </dd>
            </>
          )}
          {source.account_number_masked && (
            <>
              <dt className="text-muted-foreground">Account</dt>
              <dd className="relative z-10 justify-self-start">
                <AccountNumber sourceId={source.id} masked={source.account_number_masked} />
              </dd>
            </>
          )}
          {!compact && source.account_holder && (
            <>
              <dt className="text-muted-foreground">Holder</dt>
              <dd className="truncate">{source.account_holder}</dd>
            </>
          )}
        </dl>
      )}

      {footer && <div className="relative z-10 flex items-center justify-between gap-2 border-t pt-3">{footer}</div>}
    </Card>
  );
}
