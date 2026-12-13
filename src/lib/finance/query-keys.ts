import type { CategoryBreakdownQuery, StatementQuery, TransactionFilters, TransactionQuery } from "./types";

const root = ["finance"] as const;

/** TanStack Query keys. Calling a factory without arguments gives the prefix used to invalidate. */
export const financeKeys = {
  all: root,
  sources: () => [...root, "sources"] as const,
  categories: () => [...root, "categories"] as const,
  transactions: (filters?: TransactionFilters) =>
    filters ? ([...root, "transactions", filters] as const) : ([...root, "transactions"] as const),
  /** Under `transactions()`, so every change to a transaction refreshes it. */
  transactionBalances: (transactionId: string | null) => [...root, "transactions", "balances", transactionId] as const,
  summary: (query?: TransactionQuery) =>
    query ? ([...root, "summary", query] as const) : ([...root, "summary"] as const),
  monthly: (months?: number) =>
    months ? ([...root, "monthly", months] as const) : ([...root, "monthly"] as const),
  statement: (sourceId?: string, query?: StatementQuery) =>
    sourceId
      ? ([...root, "statement", sourceId, ...(query ? [query] : [])] as const)
      : ([...root, "statement"] as const),
  byCategory: (query?: CategoryBreakdownQuery) =>
    query ? ([...root, "by-category", query] as const) : ([...root, "by-category"] as const),
};
