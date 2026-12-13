"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { listCategories } from "@/actions/finance/categories";
import { getCategoryTotals, getMonthlyCashflow, getTransactionSummary } from "@/actions/finance/reports";
import { getSourceStatement, listMoneySources } from "@/actions/finance/sources";
import { getTransactionBalances, getTransfer, listTransactions } from "@/actions/finance/transactions";
import {
  financeKeys,
  unwrap,
  type Category,
  type CategoryBreakdownQuery,
  type CategoryTotal,
  type MoneySource,
  type MonthlyCashflow,
  type Page,
  type SourceStatement,
  type StatementQuery,
  type Transaction,
  type TransactionBalances,
  type TransactionFilters,
  type TransactionQuery,
  type TransactionSummary,
} from "@/lib/finance";

// Each hook takes the data the Server Component already loaded so the first render needs no
// request. Pass `initialData` only when it was loaded for the same arguments as the query.

export function useMoneySources(initialData?: MoneySource[]) {
  return useQuery({
    queryKey: financeKeys.sources(),
    queryFn: async () => unwrap(await listMoneySources()),
    initialData,
  });
}

export function useCategories(initialData?: Category[]) {
  return useQuery({
    queryKey: financeKeys.categories(),
    queryFn: async () => unwrap(await listCategories()),
    initialData,
  });
}

export function useTransactions(filters: TransactionFilters, initialData?: Page<Transaction>) {
  return useQuery({
    queryKey: financeKeys.transactions(filters),
    queryFn: async () => unwrap(await listTransactions(filters)),
    initialData,
    // Keep the current page on screen while the next filter/page loads.
    placeholderData: keepPreviousData,
  });
}

export function useTransactionSummary(query: TransactionQuery, initialData?: TransactionSummary) {
  return useQuery({
    queryKey: financeKeys.summary(query),
    queryFn: async () => unwrap(await getTransactionSummary(query)),
    initialData,
    placeholderData: keepPreviousData,
  });
}

export function useMonthlyCashflow(months: number, initialData?: MonthlyCashflow[]) {
  return useQuery({
    queryKey: financeKeys.monthly(months),
    queryFn: async () => unwrap(await getMonthlyCashflow(months)),
    initialData,
  });
}

export function useCategoryTotals(query: CategoryBreakdownQuery, initialData?: CategoryTotal[]) {
  return useQuery({
    queryKey: financeKeys.byCategory(query),
    queryFn: async () => unwrap(await getCategoryTotals(query)),
    initialData,
  });
}

export function useSourceStatement(sourceId: string, query: StatementQuery, initialData?: SourceStatement) {
  return useQuery({
    queryKey: financeKeys.statement(sourceId, query),
    queryFn: async () => unwrap(await getSourceStatement(sourceId, query)),
    initialData,
    placeholderData: keepPreviousData,
  });
}

/** Both sides of a transfer, to edit it. Off until there is one to load. */
export function useTransfer(transferId: string | null) {
  return useQuery({
    queryKey: [...financeKeys.transactions(), "transfer", transferId],
    queryFn: async () => unwrap(await getTransfer(transferId!)),
    enabled: transferId !== null,
  });
}

/** The source's balance just before and after one transaction (both sides for a transfer), while it is open. */
export function useTransactionBalances(transactionId: string | null) {
  return useQuery<TransactionBalances>({
    queryKey: financeKeys.transactionBalances(transactionId),
    queryFn: async () => unwrap(await getTransactionBalances(transactionId!)),
    enabled: transactionId !== null,
  });
}
