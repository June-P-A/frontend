import type { StatementQuery, TransactionFilters, TransactionQuery, TransactionStatus, TransactionType } from "./types";

// Period boundaries use UTC calendar days so the server render and the browser build the
// same query (and the backend groups months in UTC too).

export const PERIODS = [
  { value: "month", label: "This month" },
  { value: "90d", label: "Last 90 days" },
  { value: "ytd", label: "Year to date" },
  { value: "all", label: "All time" },
] as const;
export type Period = (typeof PERIODS)[number]["value"];

export const PAGE_SIZE = 20;
/** Months shown in the dashboard cash-flow chart. */
export const DASHBOARD_MONTHS = 6;
/** Rows in the dashboard's recent transactions table. */
export const RECENT_LIMIT = 8;

/** Ledger filters as they appear in the URL (`/finance/transactions?type=income&page=2`). */
export type LedgerParams = {
  q: string;
  source: string;
  type: TransactionType | "all";
  status: TransactionStatus | "all";
  category: string;
  period: Period;
  page: number;
};

export const DEFAULT_LEDGER_PARAMS: LedgerParams = {
  q: "",
  source: "all",
  type: "all",
  status: "all",
  category: "all",
  period: "all",
  page: 1,
};

const TYPES: readonly string[] = ["income", "expense", "adjustment_in", "adjustment_out", "transfer_in", "transfer_out"];
const STATUSES: readonly string[] = ["pending", "completed", "cancelled"];
const PERIOD_VALUES: readonly string[] = PERIODS.map((period) => period.value);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type RawParams = Record<string, string | string[] | undefined> | URLSearchParams;

function read(raw: RawParams, key: string): string {
  const value = raw instanceof URLSearchParams ? raw.get(key) : raw[key];
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

/** Parse untrusted URL params; anything invalid falls back to its default. */
export function parseLedgerParams(raw: RawParams): LedgerParams {
  const type = read(raw, "type");
  const status = read(raw, "status");
  const period = read(raw, "period");
  const source = read(raw, "source");
  const category = read(raw, "category");
  const page = Number.parseInt(read(raw, "page"), 10);
  return {
    q: read(raw, "q").trim().slice(0, 100),
    source: UUID.test(source) ? source : "all",
    type: TYPES.includes(type) ? (type as TransactionType) : "all",
    status: STATUSES.includes(status) ? (status as TransactionStatus) : "all",
    category: UUID.test(category) ? category : "all",
    period: PERIOD_VALUES.includes(period) ? (period as Period) : DEFAULT_LEDGER_PARAMS.period,
    page: Number.isFinite(page) && page > 0 ? page : 1,
  };
}

export function ledgerSearch(params: LedgerParams): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== DEFAULT_LEDGER_PARAMS[key as keyof LedgerParams]) search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : "";
}

export function periodStart(period: Period, now = new Date()): string | undefined {
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth();
  switch (period) {
    case "month":
      return new Date(Date.UTC(year, month, 1)).toISOString();
    case "90d":
      return new Date(Date.UTC(year, month, now.getUTCDate() - 89)).toISOString();
    case "ytd":
      return new Date(Date.UTC(year, 0, 1)).toISOString();
    case "all":
      return undefined;
  }
}

export const monthStart = (now = new Date()) => periodStart("month", now)!;

export function ledgerQuery(params: LedgerParams): TransactionQuery {
  return {
    q: params.q || undefined,
    source_id: params.source === "all" ? undefined : params.source,
    category_id: params.category === "all" ? undefined : params.category,
    transaction_type: params.type === "all" ? undefined : params.type,
    status: params.status === "all" ? undefined : params.status,
    date_from: periodStart(params.period),
  };
}

export function ledgerFilters(params: LedgerParams): TransactionFilters {
  return { ...ledgerQuery(params), limit: PAGE_SIZE, offset: (params.page - 1) * PAGE_SIZE };
}

/** A money source's statement as it appears in the URL (`/finance/accounts/<id>?period=month&page=2`). */
export type StatementParams = { period: Period; page: number };

export const DEFAULT_STATEMENT_PARAMS: StatementParams = { period: "all", page: 1 };

export function parseStatementParams(raw: RawParams): StatementParams {
  const period = read(raw, "period");
  const page = Number.parseInt(read(raw, "page"), 10);
  return {
    period: PERIOD_VALUES.includes(period) ? (period as Period) : DEFAULT_STATEMENT_PARAMS.period,
    page: Number.isFinite(page) && page > 0 ? page : 1,
  };
}

export function statementSearch(params: StatementParams): string {
  const search = new URLSearchParams();
  if (params.period !== DEFAULT_STATEMENT_PARAMS.period) search.set("period", params.period);
  if (params.page !== 1) search.set("page", String(params.page));
  const text = search.toString();
  return text ? `?${text}` : "";
}

export function statementQuery(params: StatementParams): StatementQuery {
  const query: StatementQuery = { limit: PAGE_SIZE, offset: (params.page - 1) * PAGE_SIZE };
  const dateFrom = periodStart(params.period);
  if (dateFrom) query.date_from = dateFrom;
  return query;
}
