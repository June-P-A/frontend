"use client";

import { ArrowLeftRightIcon, CheckIcon, MoreHorizontalIcon, PencilIcon, Trash2Icon, XIcon } from "lucide-react";
import { type MouseEvent, useMemo, useState } from "react";

import { Amount, StatusBadge } from "@/components/atoms";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  Badge,
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui";
import {
  useDeleteTransaction,
  useDeleteTransfer,
  useUpdateTransaction,
  useUpdateTransfer,
} from "@/hooks/finance";
import { cn } from "@/lib/utils";
import {
  byId,
  formatDate,
  formatMoney,
  formatTime,
  isTransfer,
  moneySign,
  TRANSACTION_TYPE_LABELS,
  type Category,
  type MoneySource,
  type StatementEntry,
  type Transaction,
  type TransactionStatus,
} from "@/lib/finance";
import { TransactionDetailSheet } from "../TransactionDetailSheet";
import { TransactionFormDialog } from "../TransactionFormDialog";
import { TransferDialog } from "../TransferDialog";

type Row = Transaction | StatementEntry;

type TransactionTableProps = {
  transactions: Row[];
  sources: MoneySource[];
  categories: Category[];
  /** Show the per-row menu (edit, complete, cancel, delete). */
  editable?: boolean;
  /** Dim the rows while newer data loads. */
  stale?: boolean;
  /** Add the balance before and after each row (statement rows only). */
  balances?: boolean;
  /** Leave out the source column, e.g. on one source's statement. */
  hideSource?: boolean;
  /** Below the small breakpoint, show stacked rows instead of a sideways-scrolling table. */
  stackOnMobile?: boolean;
};

const hasBalances = (row: Row): row is StatementEntry => "balance_after" in row;

/** Keeps a click on the row's menu (and its items, which React bubbles out of their portal) from opening the row. */
const stop = (event: MouseEvent) => event.stopPropagation();

export function TransactionTable({
  transactions,
  sources,
  categories,
  editable = false,
  stale,
  balances = false,
  hideSource = false,
  stackOnMobile = false,
}: Readonly<TransactionTableProps>) {
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [deleting, setDeleting] = useState<Transaction | null>(null);
  // The transaction open in the details sheet.
  const [viewing, setViewing] = useState<Transaction | null>(null);
  const update = useUpdateTransaction();
  const updateTransfer = useUpdateTransfer();
  const remove = useDeleteTransaction();
  const removeTransfer = useDeleteTransfer();
  const removing = remove.isPending || removeTransfer.isPending;
  const lookups = useMemo(
    () => ({ sources: byId(sources), categories: byId(categories) }),
    [sources, categories],
  );

  // A transfer's two sides change together, so its status goes through the transfer.
  const setStatus = (transaction: Transaction, status: TransactionStatus) =>
    transaction.transfer_id
      ? updateTransfer.mutate({ id: transaction.transfer_id, data: { status } })
      : update.mutate({ id: transaction.id, data: { status } });

  const label = (transaction: Transaction) => {
    if (isTransfer(transaction)) {
      const other = lookups.sources.get(transaction.counterpart_source_id ?? "")?.name ?? "another source";
      return transaction.transaction_type === "transfer_out" ? `To ${other}` : `From ${other}`;
    }
    const category = transaction.category_id ? lookups.categories.get(transaction.category_id) : undefined;
    return category?.name ?? TRANSACTION_TYPE_LABELS[transaction.transaction_type];
  };

  const menu = (transaction: Transaction) => (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-sm" className="max-sm:size-10" aria-label={`Actions for ${transaction.title}`}>
          <MoreHorizontalIcon />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={() => setEditing(transaction)}>
          <PencilIcon /> {isTransfer(transaction) ? "Edit transfer" : "Edit"}
        </DropdownMenuItem>
        {transaction.status !== "completed" && (
          <DropdownMenuItem onSelect={() => setStatus(transaction, "completed")}>
            <CheckIcon /> Mark completed
          </DropdownMenuItem>
        )}
        {transaction.status !== "cancelled" && (
          <DropdownMenuItem onSelect={() => setStatus(transaction, "cancelled")}>
            <XIcon /> Cancel
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onSelect={() => setDeleting(transaction)}>
          <Trash2Icon /> Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );

  // Editing or deleting from the sheet closes it first, so only one dialog is ever open.
  const moveFromSheet = (transaction: Transaction, open: (transaction: Transaction) => void) => {
    setViewing(null);
    open(transaction);
  };

  // The title is a button, so the row can be opened from the keyboard; a click anywhere on the row opens it too.
  const title = (transaction: Transaction, size?: string) => (
    <button
      type="button"
      className={cn(
        "block max-w-full truncate text-left font-medium underline-offset-4 decoration-muted-foreground/50 outline-none hover:underline focus-visible:underline focus-visible:ring-2 focus-visible:ring-ring rounded-sm",
        size,
      )}
      onClick={(event) => {
        event.stopPropagation();
        setViewing(transaction);
      }}
    >
      {transaction.title}
    </button>
  );

  const typeBadge = (transaction: Transaction) => (
    <Badge variant="outline" className="max-w-full gap-1 font-medium">
      {isTransfer(transaction) && <ArrowLeftRightIcon className="size-3 text-muted-foreground" aria-hidden />}
      <span className="truncate">{label(transaction)}</span>
    </Badge>
  );

  const amount = (transaction: Transaction) => (
    <Amount
      value={transaction.amount}
      type={transaction.transaction_type}
      className={cn(transaction.status === "cancelled" && "text-muted-foreground line-through")}
    />
  );

  return (
    <>
      <div className={cn("overflow-x-auto transition-opacity", stale && "opacity-60", stackOnMobile && "max-sm:hidden")}>
        <Table className="text-xs">
          <TableHeader>
            <TableRow className="bg-muted/50 text-[11px] uppercase tracking-wider">
              <TableHead>Date</TableHead>
              <TableHead>Description</TableHead>
              {!hideSource && <TableHead>Source</TableHead>}
              <TableHead>{balances ? "Type" : "Category"}</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              {balances && <TableHead className="text-right">Before</TableHead>}
              {balances && <TableHead className="text-right">Balance after</TableHead>}
              {editable && <TableHead className="w-10"><span className="sr-only">Actions</span></TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {transactions.map((transaction) => {
              const moves = transaction.status === "completed";
              return (
                <TableRow key={transaction.id} className="cursor-pointer" onClick={() => setViewing(transaction)}>
                  <TableCell className="whitespace-nowrap font-mono">
                    <div className="font-medium">{formatDate(transaction.transaction_date)}</div>
                    <div className="text-[10px] text-muted-foreground">{formatTime(transaction.transaction_date)}</div>
                  </TableCell>
                  <TableCell className="max-w-64">
                    {title(transaction)}
                    {transaction.description && (
                      <div className="truncate text-[11px] text-muted-foreground">{transaction.description}</div>
                    )}
                  </TableCell>
                  {!hideSource && (
                    <TableCell className="whitespace-nowrap font-medium">
                      {lookups.sources.get(transaction.source_id)?.name ?? "Unknown source"}
                    </TableCell>
                  )}
                  <TableCell className="max-w-48 whitespace-nowrap">{typeBadge(transaction)}</TableCell>
                  <TableCell>
                    <StatusBadge status={transaction.status} />
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-right font-medium">{amount(transaction)}</TableCell>
                  {balances && hasBalances(transaction) && (
                    <>
                      <TableCell className="whitespace-nowrap text-right font-mono tabular-nums text-muted-foreground">
                        {formatMoney(transaction.balance_before, { currency: false })}
                      </TableCell>
                      <TableCell
                        className={cn(
                          "whitespace-nowrap text-right font-mono tabular-nums",
                          moves ? "font-semibold" : "text-muted-foreground",
                          moves && moneySign(transaction.balance_after) < 0 && "text-rose-600 dark:text-rose-400",
                        )}
                        title={moves ? undefined : "Not completed, so the balance doesn't change"}
                      >
                        {formatMoney(transaction.balance_after, { currency: false })}
                      </TableCell>
                    </>
                  )}
                  {editable && <TableCell onClick={stop}>{menu(transaction)}</TableCell>}
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      {stackOnMobile && (
        <ul className={cn("divide-y transition-opacity sm:hidden", stale && "opacity-60")}>
          {transactions.map((transaction) => (
            <li
              key={transaction.id}
              className="flex cursor-pointer items-start gap-3 px-4 py-3 transition-colors hover:bg-muted/50"
              onClick={() => setViewing(transaction)}
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-3">
                  {title(transaction, "text-sm")}
                  <span className="shrink-0 text-sm font-medium">{amount(transaction)}</span>
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
                  <span className="font-mono">{formatDate(transaction.transaction_date)}</span>
                  {typeBadge(transaction)}
                  {transaction.status !== "completed" && <StatusBadge status={transaction.status} />}
                </div>
                {balances && hasBalances(transaction) && (
                  <div className="mt-1.5 flex items-center justify-between font-mono text-[11px] tabular-nums">
                    <span className="text-muted-foreground">Balance</span>
                    <span>
                      <span className="text-muted-foreground">{formatMoney(transaction.balance_before, { currency: false })}</span>
                      <span className="px-1 text-muted-foreground" aria-label="to">→</span>
                      <span className={cn(transaction.status === "completed" ? "font-semibold" : "text-muted-foreground")}>
                        {formatMoney(transaction.balance_after, { currency: false })}
                      </span>
                    </span>
                  </div>
                )}
              </div>
              {editable && <div onClick={stop}>{menu(transaction)}</div>}
            </li>
          ))}
        </ul>
      )}

      <TransactionDetailSheet
        transaction={viewing}
        sources={lookups.sources}
        categories={lookups.categories}
        label={viewing ? label(viewing) : ""}
        onClose={() => setViewing(null)}
        onEdit={editable ? (transaction) => moveFromSheet(transaction, setEditing) : undefined}
        onDelete={editable ? (transaction) => moveFromSheet(transaction, setDeleting) : undefined}
      />

      {editable && (
        <>
          <TransactionFormDialog
            open={editing !== null && !isTransfer(editing)}
            onOpenChange={(open) => !open && setEditing(null)}
            transaction={editing && !isTransfer(editing) ? editing : undefined}
          />
          <TransferDialog
            open={editing !== null && isTransfer(editing)}
            onOpenChange={(open) => !open && setEditing(null)}
            transferId={editing?.transfer_id ?? null}
          />
          <AlertDialog open={deleting !== null} onOpenChange={(open) => !open && setDeleting(null)}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>{deleting && isTransfer(deleting) ? "Delete this transfer?" : "Delete this transaction?"}</AlertDialogTitle>
                <AlertDialogDescription>
                  “{deleting?.title}” will be removed permanently
                  {deleting && isTransfer(deleting) ? " from both sources." : "."}
                  {deleting?.status === "completed" && " Its effect on the balances will be reversed."}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel disabled={removing}>Keep it</AlertDialogCancel>
                <AlertDialogAction
                  variant="destructive"
                  disabled={removing}
                  onClick={(event) => {
                    // Keep the dialog open until the delete finishes.
                    event.preventDefault();
                    if (!deleting) return;
                    const done = { onSuccess: () => setDeleting(null) };
                    if (deleting.transfer_id) removeTransfer.mutate(deleting.transfer_id, done);
                    else remove.mutate(deleting.id, done);
                  }}
                >
                  Delete
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </>
      )}
    </>
  );
}
