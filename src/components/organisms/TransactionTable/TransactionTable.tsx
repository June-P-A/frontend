"use client";

import { CheckIcon, CreditCardIcon, MoreHorizontalIcon, PencilIcon, Trash2Icon, XIcon } from "lucide-react";
import { useMemo, useState } from "react";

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
import { useDeleteTransaction, useUpdateTransaction } from "@/hooks/finance";
import { cn } from "@/lib/utils";
import {
  byId,
  formatDate,
  formatTime,
  TRANSACTION_TYPE_LABELS,
  type Card,
  type Category,
  type MoneySource,
  type Transaction,
  type TransactionStatus,
} from "@/lib/finance";
import { TransactionFormDialog } from "../TransactionFormDialog";

type TransactionTableProps = {
  transactions: Transaction[];
  sources: MoneySource[];
  cards: Card[];
  categories: Category[];
  /** Show the per-row menu (edit, complete, cancel, delete). */
  editable?: boolean;
  /** Dim the rows while newer data loads. */
  stale?: boolean;
};

export function TransactionTable({ transactions, sources, cards, categories, editable = false, stale }: TransactionTableProps) {
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [deleting, setDeleting] = useState<Transaction | null>(null);
  const update = useUpdateTransaction();
  const remove = useDeleteTransaction();
  const lookups = useMemo(
    () => ({ sources: byId(sources), cards: byId(cards), categories: byId(categories) }),
    [sources, cards, categories],
  );

  const setStatus = (transaction: Transaction, status: TransactionStatus) =>
    update.mutate({ id: transaction.id, data: { status } });

  return (
    <>
      <div className={cn("overflow-x-auto transition-opacity", stale && "opacity-60")}>
        <Table className="text-xs">
          <TableHeader>
            <TableRow className="bg-muted/50 text-[11px] uppercase tracking-wider">
              <TableHead>Date</TableHead>
              <TableHead>Description</TableHead>
              <TableHead>Source</TableHead>
              <TableHead>Card</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              {editable && <TableHead className="w-10"><span className="sr-only">Actions</span></TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {transactions.map((transaction) => {
              const card = transaction.card_id ? lookups.cards.get(transaction.card_id) : undefined;
              const category = transaction.category_id ? lookups.categories.get(transaction.category_id) : undefined;
              return (
                <TableRow key={transaction.id}>
                  <TableCell className="whitespace-nowrap font-mono">
                    <div className="font-medium">{formatDate(transaction.transaction_date)}</div>
                    <div className="text-[10px] text-muted-foreground">{formatTime(transaction.transaction_date)}</div>
                  </TableCell>
                  <TableCell className="max-w-64">
                    <div className="truncate font-medium">{transaction.title}</div>
                    {transaction.description && (
                      <div className="truncate text-[11px] text-muted-foreground">{transaction.description}</div>
                    )}
                  </TableCell>
                  <TableCell className="whitespace-nowrap font-medium">
                    {lookups.sources.get(transaction.source_id)?.name ?? "Unknown source"}
                  </TableCell>
                  <TableCell className="whitespace-nowrap font-mono text-[11px] text-muted-foreground">
                    {card ? (
                      <span className="inline-flex items-center gap-1">
                        <CreditCardIcon className="size-3.5" aria-hidden />
                        {card.last_four_digits ? `•••• ${card.last_four_digits}` : card.card_name}
                      </span>
                    ) : (
                      "—"
                    )}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    <Badge variant="outline" className="font-medium">
                      {category?.name ?? TRANSACTION_TYPE_LABELS[transaction.transaction_type]}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={transaction.status} />
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-right font-medium">
                    <Amount
                      value={transaction.amount}
                      type={transaction.transaction_type}
                      className={cn(transaction.status === "cancelled" && "text-muted-foreground line-through")}
                    />
                  </TableCell>
                  {editable && (
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${transaction.title}`}>
                            <MoreHorizontalIcon />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onSelect={() => setEditing(transaction)}>
                            <PencilIcon /> Edit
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
                    </TableCell>
                  )}
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      {editable && (
        <>
          <TransactionFormDialog
            open={editing !== null}
            onOpenChange={(open) => !open && setEditing(null)}
            transaction={editing ?? undefined}
          />
          <AlertDialog open={deleting !== null} onOpenChange={(open) => !open && setDeleting(null)}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete this transaction?</AlertDialogTitle>
                <AlertDialogDescription>
                  “{deleting?.title}” will be removed permanently.
                  {deleting?.status === "completed" && " Its effect on the money source balance will be reversed."}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel disabled={remove.isPending}>Keep it</AlertDialogCancel>
                <AlertDialogAction
                  variant="destructive"
                  disabled={remove.isPending}
                  onClick={(event) => {
                    // Keep the dialog open until the delete finishes.
                    event.preventDefault();
                    if (deleting) remove.mutate(deleting.id, { onSuccess: () => setDeleting(null) });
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
