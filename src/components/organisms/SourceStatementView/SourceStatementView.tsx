"use client";

import {
  ArrowDownLeftIcon,
  ArrowLeftIcon,
  ArrowLeftRightIcon,
  ArrowUpRightIcon,
  BanknoteIcon,
  LandmarkIcon,
  PlusIcon,
  ReceiptTextIcon,
  SmartphoneIcon,
  TriangleAlertIcon,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { Amount, TypeBadge } from "@/components/atoms";
import { EmptyState, PaginationBar, QueryErrorBanner } from "@/components/molecules";
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Badge,
  Button,
  ButtonGroup,
  Card,
  Spinner,
} from "@/components/ui";
import {
  useCategories,
  useMoneySources,
  useRecalculateBalance,
  useSourceStatement,
  useTransactionSummary,
} from "@/hooks/finance";
import { cn } from "@/lib/utils";
import {
  formatMoney,
  moneySign,
  PAGE_SIZE,
  PERIODS,
  periodStart,
  statementQuery,
  statementSearch,
  subtractMoney,
  type Category,
  type MoneySource,
  type SourceStatement,
  type StatementParams,
  type TransactionSummary,
} from "@/lib/finance";
import { TransactionFormDialog } from "../TransactionFormDialog";
import { TransactionTable } from "../TransactionTable";
import { TransferDialog } from "../TransferDialog";

const ICONS = { bank: LandmarkIcon, ewallet: SmartphoneIcon, cash: BanknoteIcon } as const;

export type SourceStatementData = {
  params: StatementParams;
  statement: SourceStatement;
  summary: TransactionSummary;
  sources: MoneySource[];
  categories: Category[];
};

/** One money source's statement: its balance, the period's movement and every transaction with its running balance. */
export function SourceStatementView({ sourceId, initial }: { sourceId: string; initial: SourceStatementData }) {
  const [params, setParams] = useState(initial.params);
  const [recording, setRecording] = useState(false);
  const [transferring, setTransferring] = useState(false);
  const isInitial = statementSearch(params) === statementSearch(initial.params);

  const sources = useMoneySources(initial.sources);
  const categories = useCategories(initial.categories);
  const query = statementQuery(params);
  const statement = useSourceStatement(sourceId, query, isInitial ? initial.statement : undefined);
  const summaryQuery = { source_id: sourceId, date_from: periodStart(params.period) };
  const summary = useTransactionSummary(summaryQuery, isInitial ? initial.summary : undefined);
  const recalculate = useRecalculateBalance();

  // Mirror the period and page in the URL (without a server round trip) so the view can be shared and reloaded.
  useEffect(() => {
    const url = `${window.location.pathname}${statementSearch(params)}`;
    if (url !== `${window.location.pathname}${window.location.search}`) window.history.replaceState(null, "", url);
  }, [params]);

  const data = statement.data ?? initial.statement;
  const source = sources.data?.find((item) => item.id === sourceId);
  const Icon = ICONS[source?.source_type ?? "bank"];
  const currency = data.currency;
  const money = (value: string) => formatMoney(value, { currency });
  const lastPage = Math.max(1, Math.ceil(data.page.total / PAGE_SIZE));
  if (!statement.isPlaceholderData && params.page > lastPage) setParams({ ...params, page: lastPage });
  const periodLabel = PERIODS.find((period) => period.value === params.period)?.label ?? "";
  const net = subtractMoney(data.closing_balance, data.opening_balance);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4">
        <Button asChild variant="ghost" size="sm" className="-ml-2 w-fit text-muted-foreground">
          <Link href="/finance/accounts">
            <ArrowLeftIcon data-icon="inline-start" /> Accounts
          </Link>
        </Button>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-lg border bg-muted">
              <Icon className="size-5" aria-hidden />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate text-2xl font-semibold tracking-tight">{data.name}</h1>
                {source && <TypeBadge kind="source" value={source.source_type} />}
                {source && !source.is_active && (
                  <Badge variant="outline" className="text-[10px] text-muted-foreground">
                    Inactive
                  </Badge>
                )}
              </div>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {[source?.bank_name, source?.account_number_masked].filter(Boolean).join(" · ") ||
                  "Every transaction on this source, with its balance before and after."}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => setTransferring(true)} disabled={source?.is_active === false}>
              <ArrowLeftRightIcon data-icon="inline-start" /> Transfer money
            </Button>
            <Button size="sm" onClick={() => setRecording(true)} disabled={source?.is_active === false}>
              <PlusIcon data-icon="inline-start" /> Record transaction
            </Button>
          </div>
        </div>
      </div>

      <QueryErrorBanner queries={[sources, categories, statement, summary]} />

      {!data.balance_matches && (
        <Alert className="border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200">
          <TriangleAlertIcon />
          <AlertTitle>The balance doesn&apos;t match the transactions</AlertTitle>
          <AlertDescription className="text-amber-900/80 dark:text-amber-200/80">
            <p>
              June shows {money(data.current_balance)}, but the opening balance plus every completed transaction comes to{" "}
              {money(data.ledger_balance)}.
            </p>
            <Button
              size="sm"
              variant="outline"
              className="mt-2 border-amber-400 bg-transparent hover:bg-amber-100 dark:hover:bg-amber-500/20"
              disabled={recalculate.isPending}
              onClick={() => recalculate.mutate(sourceId)}
            >
              {recalculate.isPending && <Spinner data-icon="inline-start" />}
              Recalculate balance
            </Button>
          </AlertDescription>
        </Alert>
      )}

      <Card className="gap-0 overflow-hidden py-0">
        <div className="flex flex-col gap-1 p-5 sm:p-6">
          <span className="text-xs font-medium text-muted-foreground">Current balance</span>
          <span
            className={cn(
              "font-mono text-3xl font-semibold tracking-tight tabular-nums sm:text-4xl",
              moneySign(data.current_balance) < 0 && "text-rose-600 dark:text-rose-400",
            )}
          >
            {money(data.current_balance)}
          </span>
        </div>
        <dl className="grid grid-cols-2 border-t bg-muted/30 lg:grid-cols-4 [&>div]:border-border [&>div]:p-4 [&>div]:sm:px-6">
          <Figure label={params.period === "all" ? "Opening balance" : "Balance at start"} className="border-r border-b lg:border-b-0">
            {money(data.opening_balance)}
          </Figure>
          <Figure
            label="Money in"
            icon={<ArrowDownLeftIcon className="size-3.5 text-emerald-600 dark:text-emerald-400" aria-hidden />}
            hint={`${summary.data?.inflow_count ?? 0} completed`}
            className="border-b lg:border-r lg:border-b-0"
          >
            <Amount value={summary.data?.inflow ?? "0"} className="text-emerald-600 dark:text-emerald-400" />
          </Figure>
          <Figure
            label="Money out"
            icon={<ArrowUpRightIcon className="size-3.5 text-rose-600 dark:text-rose-400" aria-hidden />}
            hint={`${summary.data?.outflow_count ?? 0} completed`}
            className="border-r"
          >
            <Amount value={`-${summary.data?.outflow ?? "0"}`} tone="auto" />
          </Figure>
          <Figure
            label={params.period === "all" ? "Balance now" : "Balance at end"}
            hint={<Amount value={net} tone="auto" className="text-[11px]" />}
          >
            {money(data.closing_balance)}
          </Figure>
        </dl>
      </Card>

      <Card className="gap-0 py-0">
        <div className="flex flex-col gap-3 border-b px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold">Statement</h2>
            <Badge variant="outline" className="font-mono text-[11px]">
              {data.page.total} {data.page.total === 1 ? "record" : "records"}
            </Badge>
            {statement.isFetching && <Spinner className="size-3.5 text-muted-foreground" aria-label="Updating" />}
          </div>
          <ButtonGroup aria-label="Period" className="max-sm:w-full">
            {PERIODS.map((period) => (
              <Button
                key={period.value}
                size="sm"
                className="max-sm:h-10 max-sm:flex-1"
                variant={params.period === period.value ? "default" : "outline"}
                aria-pressed={params.period === period.value}
                onClick={() => setParams({ period: period.value, page: 1 })}
              >
                {period.label}
              </Button>
            ))}
          </ButtonGroup>
        </div>
        {data.page.items.length > 0 ? (
          <>
            <TransactionTable
              editable
              balances
              hideSource
              stackOnMobile
              transactions={data.page.items}
              sources={sources.data ?? []}
              categories={categories.data ?? []}
              stale={statement.isPlaceholderData}
            />
            <div className="border-t px-4 py-3">
              <PaginationBar
                page={params.page}
                pageSize={PAGE_SIZE}
                total={data.page.total}
                disabled={statement.isFetching}
                onPageChange={(page) => setParams({ ...params, page })}
              />
            </div>
          </>
        ) : (
          <div className="p-4">
            <EmptyState
              icon={ReceiptTextIcon}
              title={params.period === "all" ? "No transactions yet" : `Nothing in ${periodLabel.toLowerCase()}`}
              description={
                params.period === "all"
                  ? `Record income, an expense or a transfer for ${data.name}.`
                  : `The balance stayed at ${money(data.opening_balance)}.`
              }
              action={
                params.period === "all" ? undefined : (
                  <Button size="sm" variant="outline" onClick={() => setParams({ period: "all", page: 1 })}>
                    Show all time
                  </Button>
                )
              }
            />
          </div>
        )}
      </Card>

      <TransactionFormDialog open={recording} onOpenChange={setRecording} defaultSourceId={sourceId} />
      <TransferDialog open={transferring} onOpenChange={setTransferring} defaultFromId={sourceId} />
    </div>
  );
}

function Figure({ label, icon, hint, className, children }: {
  label: string;
  icon?: React.ReactNode;
  hint?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-1", className)}>
      <dt className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
        {icon}
        {label}
      </dt>
      <dd className="truncate font-mono text-sm font-semibold tabular-nums sm:text-base">{children}</dd>
      {hint && <dd className="text-[11px] text-muted-foreground">{hint}</dd>}
    </div>
  );
}
