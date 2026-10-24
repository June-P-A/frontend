"use server";

import { backendFetch, toResult } from "@/lib/finance/api.server";
import type {
  ActionResult,
  CategoryBreakdownQuery,
  CategoryTotal,
  MonthlyCashflow,
  TransactionQuery,
  TransactionSummary,
} from "@/lib/finance";

export async function getTransactionSummary(query: TransactionQuery): Promise<ActionResult<TransactionSummary>> {
  return toResult(() => backendFetch<TransactionSummary>("/transactions/summary", { query }));
}

export async function getMonthlyCashflow(months: number): Promise<ActionResult<MonthlyCashflow[]>> {
  return toResult(() => backendFetch<MonthlyCashflow[]>("/transactions/monthly", { query: { months } }));
}

export async function getCategoryTotals(query: CategoryBreakdownQuery): Promise<ActionResult<CategoryTotal[]>> {
  return toResult(() => backendFetch<CategoryTotal[]>("/transactions/by-category", { query }));
}
