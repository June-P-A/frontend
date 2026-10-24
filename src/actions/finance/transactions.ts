"use server";

import { backendFetch, toResult } from "@/lib/finance/api.server";
import type {
  ActionResult,
  Page,
  Transaction,
  TransactionCreate,
  TransactionFilters,
  TransactionUpdate,
} from "@/lib/finance";

const path = (id: string) => `/transactions/${encodeURIComponent(id)}`;

export async function listTransactions(filters: TransactionFilters): Promise<ActionResult<Page<Transaction>>> {
  return toResult(() => backendFetch<Page<Transaction>>("/transactions", { query: filters }));
}

export async function createTransaction(data: TransactionCreate): Promise<ActionResult<Transaction>> {
  return toResult(() => backendFetch<Transaction>("/transactions", { method: "POST", body: data }));
}

export async function updateTransaction(id: string, data: TransactionUpdate): Promise<ActionResult<Transaction>> {
  return toResult(() => backendFetch<Transaction>(path(id), { method: "PATCH", body: data }));
}

export async function deleteTransaction(id: string): Promise<ActionResult<void>> {
  return toResult(() => backendFetch<void>(path(id), { method: "DELETE" }));
}
