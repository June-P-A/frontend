"use client";

import { ArrowDownLeftIcon, ArrowUpRightIcon, ChevronRightIcon, LandmarkIcon, PlusIcon, ReceiptTextIcon, WalletIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { Amount } from "@/components/atoms";
import { EmptyState, QueryErrorBanner, SectionHeader, ShareList, SourceCard, StatCard } from "@/components/molecules";
import { Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Tabs, TabsList, TabsTrigger } from "@/components/ui";
import {
  useCards,
  useCategories,
  useCategoryTotals,
  useMoneySources,
  useMonthlyCashflow,
  useTransactions,
  useTransactionSummary,
} from "@/hooks/finance";
import {
  activeCardsBySource,
  DASHBOARD_MONTHS,
  formatMonth,
  RECENT_LIMIT,
  SOURCE_TYPE_LABELS,
  compareMoney,
  moneySign,
  sumMoney,
  type Card as DebitCard,
  type Category,
  type CategoryTotal,
  type MoneySource,
  type MonthlyCashflow,
  type Page,
  type Transaction,
  type TransactionSummary,
} from "@/lib/finance";
import { CashflowChart } from "../CashflowChart";
import { TransactionFormDialog } from "../TransactionFormDialog";
import { TransactionTable } from "../TransactionTable";

const RECENT_TABS = [
  { value: "all", label: "All" },
  { value: "income", label: "Income" },
  { value: "expense", label: "Expenses" },
] as const;
type RecentTab = (typeof RECENT_TABS)[number]["value"];

export type DashboardData = {
  /** Start of the current month (UTC) the month-to-date figures were loaded for. */
  monthStart: string;
  sources: MoneySource[];
  cards: DebitCard[];
  categories: Category[];
  summary: TransactionSummary;
  monthly: MonthlyCashflow[];
  expenses: CategoryTotal[];
  recent: Page<Transaction>;
};

export function DashboardView({ initial }: { initial: DashboardData }) {
  const [recentTab, setRecentTab] = useState<RecentTab>("all");
  const [recording, setRecording] = useState(false);
  const monthQuery = { date_from: initial.monthStart };

  const sources = useMoneySources(initial.sources);
  const cards = useCards(initial.cards);
  const categories = useCategories(initial.categories);
  const summary = useTransactionSummary(monthQuery, initial.summary);
  const monthly = useMonthlyCashflow(DASHBOARD_MONTHS, initial.monthly);
  const expenses = useCategoryTotals({ category_type: "expense", ...monthQuery }, initial.expenses);
  const recent = useTransactions(
    { limit: RECENT_LIMIT, offset: 0, transaction_type: recentTab === "all" ? undefined : recentTab },
    recentTab === "all" ? initial.recent : undefined,
  );


  const sourceList = sources.data ?? [];
  const cardList = cards.data ?? [];
  const cardsBySource = activeCardsBySource(cardList);
  const active = sourceList.filter((source) => source.is_active);
  const totalBalance = sumMoney(active.map((source) => source.current_balance));
  const typeCounts = (Object.keys(SOURCE_TYPE_LABELS) as (keyof typeof SOURCE_TYPE_LABELS)[])
    .map((type) => ({ type, count: active.filter((source) => source.source_type === type).length }))
    .filter(({ count }) => count > 0);
  const months = monthly.data ?? [];
  const bestMonth = months.reduce<MonthlyCashflow | null>(
    (best, row) => (moneySign(row.inflow) > 0 && (!best || compareMoney(row.inflow, best.inflow) > 0) ? row : best),
    null,
  );
  const expenseShares = (expenses.data ?? []).slice(0, 5).map((row) => ({ id: row.category_id, label: row.name, value: row.total }));

  return (
    <div className="flex flex-col gap-6">
      <SectionHeader
        as="h1"
        title="Overview"
        description="Balances, this month's cash flow and recent activity."
        action={
          <Button size="sm" onClick={() => setRecording(true)}>
            <PlusIcon data-icon="inline-start" /> New transaction
          </Button>
        }
      />

      <QueryErrorBanner
        title="Some figures may be out of date"
        queries={[sources, cards, categories, summary, monthly, expenses, recent]}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total balance"
          icon={WalletIcon}
          value={<Amount value={totalBalance} />}
          hint="Across active money sources"
        />
        <StatCard
          label="Inflow this month"
          icon={ArrowDownLeftIcon}
          iconClassName="text-emerald-600 dark:text-emerald-400"
          value={<Amount value={summary.data?.inflow ?? "0"} tone="auto" className="text-emerald-600 dark:text-emerald-400" />}
          hint={`${summary.data?.inflow_count ?? 0} completed · income + adjustments in`}
        />
        <StatCard
          label="Outflow this month"
          icon={ArrowUpRightIcon}
          iconClassName="text-rose-600"
          value={<Amount value={`-${summary.data?.outflow ?? "0"}`} tone="auto" />}
          hint={`${summary.data?.outflow_count ?? 0} completed · expenses + adjustments out`}
        />
        <StatCard
          label="Active money sources"
          icon={LandmarkIcon}
          value={<span className="font-mono">{active.length}</span>}
          hint={typeCounts.map(({ type, count }) => `${count} ${SOURCE_TYPE_LABELS[type]}`).join(" · ") || "None yet"}
        />
      </div>

      <section className="flex flex-col gap-3">
        <SectionHeader
          title="Accounts"
          description="Current balance of each active money source."
          action={
            <Button asChild variant="link" size="sm">
              <Link href="/finance/accounts">
                Manage accounts <ChevronRightIcon data-icon="inline-end" />
              </Link>
            </Button>
          }
        />
        {active.length === 0 ? (
          <EmptyState
            icon={LandmarkIcon}
            title="No money sources yet"
            description="Add a bank account, e-wallet or cash to start tracking."
            action={
              <Button asChild size="sm">
                <Link href="/finance/accounts">Add money source</Link>
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            {active.map((source) => (
              <SourceCard
                key={source.id}
                compact
                source={source}
                cards={cardsBySource.get(source.id) ?? []}
              />
            ))}
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-8">
          <CardHeader>
            <CardTitle className="text-sm">Cash flow</CardTitle>
            <CardDescription>Completed inflow and outflow for the last {DASHBOARD_MONTHS} months</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <CashflowChart data={months} />
            <div className="grid grid-cols-2 gap-3 border-t pt-3">
              <div className="rounded-md border bg-muted/50 p-2.5">
                <span className="text-[10px] uppercase text-muted-foreground">Net this month</span>
                <div className="text-sm font-semibold">
                  <Amount value={summary.data?.net ?? "0"} tone="auto" />
                </div>
              </div>
              <div className="rounded-md border bg-muted/50 p-2.5">
                <span className="text-[10px] uppercase text-muted-foreground">Highest inflow month</span>
                <div className="text-sm font-semibold">
                  {bestMonth ? `${formatMonth(bestMonth.month)} · ` : "—"}
                  {bestMonth && <Amount value={bestMonth.inflow} />}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle className="text-sm">Spending by category</CardTitle>
            <CardDescription>Completed expenses this month</CardDescription>
          </CardHeader>
          <CardContent>
            {expenseShares.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">No categorised expenses this month.</p>
            ) : (
              <ShareList items={expenseShares} />
            )}
          </CardContent>
        </Card>
      </div>

      <Card className="gap-0 py-0">
        <div className="flex flex-col gap-3 border-b p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-semibold">Recent transactions</h2>
            <p className="text-xs text-muted-foreground">The latest {RECENT_LIMIT} entries</p>
          </div>
          <div className="flex items-center gap-2">
            <Tabs value={recentTab} onValueChange={(value) => setRecentTab(value as RecentTab)}>
              <TabsList>
                {RECENT_TABS.map((tab) => (
                  <TabsTrigger key={tab.value} value={tab.value} className="text-xs">
                    {tab.label}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
            <Button asChild variant="outline" size="sm">
              <Link href="/finance/transactions">View all</Link>
            </Button>
          </div>
        </div>
        {recent.data && recent.data.items.length > 0 ? (
          <TransactionTable
            transactions={recent.data.items}
            sources={sourceList}
            cards={cardList}
            categories={categories.data ?? []}
            stale={recent.isPlaceholderData}
          />
        ) : (
          <div className="p-4">
            <EmptyState icon={ReceiptTextIcon} title="No transactions yet" description="Recorded transactions appear here." />
          </div>
        )}
      </Card>

      <TransactionFormDialog open={recording} onOpenChange={setRecording} />
    </div>
  );
}
