import { BanknoteIcon, LandmarkIcon, SmartphoneIcon } from "lucide-react";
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
  /** Makes the name a link, e.g. to the source's statement. */
  href?: string;
};

export function SourceCard({ source, compact = false, headerAction, footer, href }: Readonly<SourceCardProps>) {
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
              <h3 className="truncate text-sm font-semibold">
                {href ? (
                  <Link
                    href={href}
                    className="underline-offset-4 decoration-muted-foreground/50 hover:underline focus-visible:underline"
                  >
                    {source.name}
                  </Link>
                ) : (
                  source.name
                )}
              </h3>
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
              <dd>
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

      {footer && <div className="flex items-center justify-between gap-2 border-t pt-3">{footer}</div>}
    </Card>
  );
}
