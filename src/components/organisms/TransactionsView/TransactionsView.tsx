"use client";

import { ArrowDownLeftIcon, ArrowUpRightIcon, DownloadIcon, PlusIcon, ReceiptTextIcon, ScaleIcon } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { Amount } from "@/components/atoms";
import {
  EmptyState,
  LedgerFilters,
  PaginationBar,
  QueryErrorBanner,
  SectionHeader,
  StatCard,
} from "@/components/molecules";
import { Badge, Button, Card } from "@/components/ui";
import { useCards, useCategories, useMoneySources, useTransactions, useTransactionSummary } from "@/hooks/finance";
import {
  DEFAULT_LEDGER_PARAMS,
  ledgerFilters,
  ledgerQuery,
  ledgerSearch,
  PAGE_SIZE,
  type Card as DebitCard,
  type Category,
  type LedgerParams,
  type MoneySource,
  type Page,
  type Transaction,
  type TransactionSummary,
} from "@/lib/finance";
import { TransactionFormDialog } from "../TransactionFormDialog";
import { TransactionTable } from "../TransactionTable";

export type TransactionsData = {
  params: LedgerParams;
  page: Page<Transaction>;
  summary: TransactionSummary;
  sources: MoneySource[];
  cards: DebitCard[];
  categories: Category[];
};

export function TransactionsView({ initial }: { initial: TransactionsData }) {
  const [params, setParams] = useState(initial.params);
  const [recording, setRecording] = useState(false);
  const isInitial = ledgerSearch(params) === ledgerSearch(initial.params);

  const sources = useMoneySources(initial.sources);
  const cards = useCards(initial.cards);
  const categories = useCategories(initial.categories);
  const transactions = useTransactions(ledgerFilters(params), isInitial ? initial.page : undefined);
  const summary = useTransactionSummary(ledgerQuery(params), isInitial ? initial.summary : undefined);

  // Mirror the filters in the URL (without a server round trip) so views can be shared and reloaded.
  useEffect(() => {
    const url = `${window.location.pathname}${ledgerSearch(params)}`;
    if (url !== `${window.location.pathname}${window.location.search}`) window.history.replaceState(null, "", url);
  }, [params]);

  const updateParams = useCallback(
    (changes: Partial<LedgerParams>) => setParams((current) => ({ ...current, ...changes, page: changes.page ?? 1 })),
    [],
  );

  const page = transactions.data;
  const lastPage = Math.max(1, Math.ceil((page?.total ?? 0) / PAGE_SIZE));
  const pastLastPage = Boolean(page) && !transactions.isPlaceholderData && params.page > lastPage;

  // Deleting the final rows of the last page can leave us past the end; step back during render.
  if (pastLastPage) setParams({ ...params, page: lastPage });
  const exportHref = `/finance/transactions/export${ledgerSearch({ ...params, page: 1 })}`;

  return (
    <div className="flex flex-col gap-6">
      <SectionHeader
        as="h1"
        title="Transactions"
        description="Record, filter and correct your income, expenses and adjustments."
        action={
          <>
            <Button asChild variant="outline" size="sm">
              <a href={exportHref} download>
                <DownloadIcon data-icon="inline-start" /> Export CSV
              </a>
            </Button>
            <Button size="sm" onClick={() => setRecording(true)}>
              <PlusIcon data-icon="inline-start" /> Record transaction
            </Button>
          </>
        }
      />

      <QueryErrorBanner queries={[sources, cards, categories, transactions, summary]} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Inflow"
          icon={ArrowDownLeftIcon}
          iconClassName="text-emerald-600 dark:text-emerald-400"
          value={<Amount value={summary.data?.inflow ?? "0"} className="text-emerald-600 dark:text-emerald-400" />}
          hint={`${summary.data?.inflow_count ?? 0} completed entries`}
        />
        <StatCard
          label="Outflow"
          icon={ArrowUpRightIcon}
          iconClassName="text-rose-600"
          value={<Amount value={`-${summary.data?.outflow ?? "0"}`} tone="auto" />}
          hint={`${summary.data?.outflow_count ?? 0} completed entries`}
        />
        <StatCard
          label="Net"
          icon={ScaleIcon}
          value={<Amount value={summary.data?.net ?? "0"} tone="auto" />}
          hint="Completed transactions matching the filters"
        />
      </div>

      <LedgerFilters
        params={params}
        sources={sources.data ?? []}
        categories={categories.data ?? []}
        onChange={updateParams}
      />

      <Card className="gap-0 py-0">
        <div className="flex items-center gap-2 border-b px-4 py-3">
          <h2 className="text-sm font-semibold">Ledger</h2>
          <Badge variant="outline" className="font-mono text-[11px]">
            {page?.total ?? 0} records
          </Badge>
        </div>
        {page && page.items.length > 0 ? (
          <>
            <TransactionTable
              editable
              transactions={page.items}
              sources={sources.data ?? []}
              cards={cards.data ?? []}
              categories={categories.data ?? []}
              stale={transactions.isPlaceholderData}
            />
            <div className="border-t px-4 py-3">
              <PaginationBar
                page={params.page}
                pageSize={PAGE_SIZE}
                total={page.total}
                disabled={transactions.isFetching}
                onPageChange={(next) => updateParams({ page: next })}
              />
            </div>
          </>
        ) : (
          <div className="p-4">
            <EmptyState
              icon={ReceiptTextIcon}
              title={ledgerSearch(params) ? "No matching transactions" : "No transactions yet"}
              description={ledgerSearch(params) ? "Try changing or clearing the filters." : "Record your first income or expense."}
              action={
                ledgerSearch(params) ? (
                  <Button size="sm" variant="outline" onClick={() => setParams(DEFAULT_LEDGER_PARAMS)}>
                    Clear filters
                  </Button>
                ) : undefined
              }
            />
          </div>
        )}
      </Card>

      <TransactionFormDialog
        open={recording}
        onOpenChange={setRecording}
        defaultSourceId={params.source === "all" ? undefined : params.source}
      />
    </div>
  );
}
