"use client";

import { ArrowLeftRightIcon, ArrowRightIcon, ChevronRightIcon, PencilIcon, RotateCwIcon, Trash2Icon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { Amount, StatusBadge } from "@/components/atoms";
import {
  Badge,
  Button,
  Separator,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  Skeleton,
} from "@/components/ui";
import { useTransactionBalances } from "@/hooks/finance";
import { useIsMobile } from "@/hooks/use-mobile";
import {
  formatDate,
  formatMoney,
  formatTime,
  isTransfer,
  moneySign,
  subtractMoney,
  type BalanceSide,
  type Category,
  type MoneySource,
  type Transaction,
} from "@/lib/finance";
import { cn } from "@/lib/utils";

type TransactionDetailSheetProps = {
  /** The transaction to show; the sheet is open while it is set. */
  transaction: Transaction | null;
  sources: Map<string, MoneySource>;
  categories: Map<string, Category>;
  /** What the table calls the row: its category, its type, or "To Uber" for a transfer. */
  label: string;
  onClose: () => void;
  /** Given when the transaction may be changed here. */
  onEdit?: (transaction: Transaction) => void;
  onDelete?: (transaction: Transaction) => void;
};

/** One transaction in full, with what it did to its source's balance (both sides for a transfer). */
export function TransactionDetailSheet({
  transaction,
  sources,
  categories,
  label,
  onClose,
  onEdit,
  onDelete,
}: Readonly<TransactionDetailSheetProps>) {
  const mobile = useIsMobile();

  return (
    <Sheet open={transaction !== null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent
        side={mobile ? "bottom" : "right"}
        className={cn("gap-0 sm:max-w-md", mobile && "max-h-[88dvh] rounded-t-xl")}
      >
        {transaction && (
          <Details
            transaction={transaction}
            sources={sources}
            categories={categories}
            label={label}
            onEdit={onEdit}
            onDelete={onDelete}
          />
        )}
      </SheetContent>
    </Sheet>
  );
}

function Details({
  transaction,
  sources,
  categories,
  label,
  onEdit,
  onDelete,
}: Readonly<Omit<TransactionDetailSheetProps, "transaction" | "onClose"> & { transaction: Transaction }>) {
  const transfer = isTransfer(transaction);
  const source = sources.get(transaction.source_id);
  const category = transaction.category_id ? categories.get(transaction.category_id) : undefined;
  const cancelled = transaction.status === "cancelled";

  return (
    <>
      <SheetHeader className="gap-3 border-b px-5 pt-5 pb-4">
        <div className="flex flex-wrap items-center gap-1.5 pr-8">
          <StatusBadge status={transaction.status} />
          <Badge variant="outline" className="gap-1 font-medium">
            {transfer && <ArrowLeftRightIcon className="size-3 text-muted-foreground" aria-hidden />}
            {label}
          </Badge>
        </div>
        <div className="min-w-0">
          <SheetTitle className="text-base leading-snug break-words">{transaction.title}</SheetTitle>
          <SheetDescription className="font-mono text-xs">
            {formatDate(transaction.transaction_date)} · {formatTime(transaction.transaction_date)}
          </SheetDescription>
        </div>
        <Amount
          value={transaction.amount}
          type={transaction.transaction_type}
          className={cn("text-3xl font-semibold tracking-tight", cancelled && "text-muted-foreground line-through")}
        />
      </SheetHeader>

      <div className="flex-1 overflow-y-auto px-5 py-5">
        <Balances transactionId={transaction.id} />

        <Separator className="my-5" />

        <dl className="grid grid-cols-[7rem_1fr] gap-x-4 gap-y-3 text-sm">
          <Item term={transfer ? "From" : "Account"}>
            {transfer && transaction.transaction_type === "transfer_in"
              ? sourceName(sources, transaction.counterpart_source_id)
              : (source?.name ?? "Unknown source")}
          </Item>
          {transfer && (
            <Item term="To">
              {transaction.transaction_type === "transfer_in"
                ? (source?.name ?? "Unknown source")
                : sourceName(sources, transaction.counterpart_source_id)}
            </Item>
          )}
          {!transfer && <Item term="Category">{category?.name ?? <Muted>None</Muted>}</Item>}
          <Item term="Description">
            {transaction.description ? (
              <span className="whitespace-pre-line break-words">{transaction.description}</span>
            ) : (
              <Muted>None</Muted>
            )}
          </Item>
          <Item term="Recorded">
            <span className="font-mono text-xs">
              {formatDate(transaction.created_at)} · {formatTime(transaction.created_at)}
            </span>
          </Item>
          {transaction.updated_at !== transaction.created_at && (
            <Item term="Last changed">
              <span className="font-mono text-xs">
                {formatDate(transaction.updated_at)} · {formatTime(transaction.updated_at)}
              </span>
            </Item>
          )}
        </dl>
      </div>

      {(onEdit || onDelete) && (
        <SheetFooter className="flex-row border-t px-5 py-4">
          {onEdit && (
            <Button variant="outline" className="flex-1 max-sm:h-11" onClick={() => onEdit(transaction)}>
              <PencilIcon data-icon="inline-start" /> {transfer ? "Edit transfer" : "Edit transaction"}
            </Button>
          )}
          {onDelete && (
            <Button
              variant="outline"
              className="flex-1 text-destructive hover:text-destructive max-sm:h-11"
              onClick={() => onDelete(transaction)}
            >
              <Trash2Icon data-icon="inline-start" /> {transfer ? "Delete transfer" : "Delete transaction"}
            </Button>
          )}
        </SheetFooter>
      )}
    </>
  );
}

/** The balance just before and after the transaction, as the account's statement shows it. */
function Balances({ transactionId }: Readonly<{ transactionId: string }>) {
  const balances = useTransactionBalances(transactionId);

  return (
    <section aria-labelledby="balance-heading">
      <h3 id="balance-heading" className="mb-3 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
        {balances.data && balances.data.sides.length > 1 ? "Balances" : "Balance"}
      </h3>

      {balances.isPending && (
        <div className="space-y-2" aria-busy="true" aria-label="Loading balances">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-14 w-full" />
        </div>
      )}

      {balances.isError && (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-dashed p-3 text-xs text-muted-foreground">
          <span>Couldn&apos;t load the balances.</span>
          <Button size="xs" variant="outline" onClick={() => balances.refetch()} disabled={balances.isFetching}>
            <RotateCwIcon data-icon="inline-start" className={balances.isFetching ? "animate-spin motion-reduce:animate-none" : undefined} />
            Try again
          </Button>
        </div>
      )}

      {balances.data && (
        <div className="space-y-3">
          {balances.data.sides.map((side) => (
            <Side key={side.source_id} side={side} />
          ))}
          {!balances.data.counts && (
            <p className="text-xs text-muted-foreground">
              Not counted in the balance until it&apos;s completed, so the balance stays the same.
            </p>
          )}
        </div>
      )}
    </section>
  );
}

function Side({ side }: Readonly<{ side: BalanceSide }>) {
  const change = subtractMoney(side.balance_after, side.balance_before);
  const direction = moneySign(change);
  const money = (value: string) => formatMoney(value, { currency: side.currency });

  return (
    <div className="rounded-lg border bg-muted/40">
      <Link
        href={`/finance/accounts/${side.source_id}`}
        className="group/side flex items-center justify-between gap-2 rounded-t-lg px-3 pt-2.5 pb-2 text-xs font-medium outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="truncate">{side.source_name}</span>
        <span className="flex shrink-0 items-center gap-0.5 text-muted-foreground group-hover/side:text-foreground">
          Statement
          <ChevronRightIcon className="size-3.5 transition-transform group-hover/side:translate-x-0.5 motion-reduce:transition-none" aria-hidden />
        </span>
      </Link>
      <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-2 border-t px-3 pt-2 pb-3">
        <div className="min-w-0">
          <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Before</div>
          <div className="truncate font-mono text-sm tabular-nums text-muted-foreground">{money(side.balance_before)}</div>
        </div>
        <div className="flex flex-col items-center pb-0.5">
          <span
            className={cn(
              "font-mono text-[11px] tabular-nums",
              direction > 0 && "text-emerald-600 dark:text-emerald-400",
              direction < 0 && "text-rose-600 dark:text-rose-400",
              direction === 0 && "text-muted-foreground",
            )}
          >
            {direction === 0 ? "No change" : formatMoney(change, { sign: "always", currency: false })}
          </span>
          <ArrowRightIcon className="size-3.5 text-muted-foreground" aria-label="to" />
        </div>
        <div className="min-w-0 text-right">
          <div className="text-[10px] uppercase tracking-wider text-muted-foreground">After</div>
          <div
            className={cn(
              "truncate font-mono text-sm font-semibold tabular-nums",
              moneySign(side.balance_after) < 0 && "text-rose-600 dark:text-rose-400",
            )}
          >
            {money(side.balance_after)}
          </div>
        </div>
      </div>
    </div>
  );
}

function Item({ term, children }: Readonly<{ term: string; children: ReactNode }>) {
  return (
    <>
      <dt className="text-muted-foreground">{term}</dt>
      <dd className="min-w-0">{children}</dd>
    </>
  );
}

function Muted({ children }: Readonly<{ children: ReactNode }>) {
  return <span className="text-muted-foreground">{children}</span>;
}

function sourceName(sources: Map<string, MoneySource>, id: string | null) {
  return (id ? sources.get(id)?.name : undefined) ?? "Unknown source";
}
