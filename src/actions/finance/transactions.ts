"use server";

import { backendFetch, toResult } from "@/lib/finance/api.server";
import type {
  ActionResult,
  Page,
  Transaction,
  TransactionBalances,
  TransactionCreate,
  TransactionFilters,
  TransactionUpdate,
  Transfer,
  TransferCreate,
  TransferUpdate,
} from "@/lib/finance";

const path = (id: string) => `/transactions/${encodeURIComponent(id)}`;
const transferPath = (id: string) => `/transactions/transfers/${encodeURIComponent(id)}`;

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

/** The source's balance just before and after a transaction (both sides for a transfer). */
export async function getTransactionBalances(id: string): Promise<ActionResult<TransactionBalances>> {
  return toResult(() => backendFetch<TransactionBalances>(`${path(id)}/balances`));
}

// ---- transfers: both sides are always written, changed and deleted together

export async function getTransfer(id: string): Promise<ActionResult<Transfer>> {
  return toResult(() => backendFetch<Transfer>(transferPath(id)));
}

export async function createTransfer(data: TransferCreate): Promise<ActionResult<Transfer>> {
  return toResult(() => backendFetch<Transfer>("/transactions/transfers", { method: "POST", body: data }));
}

export async function updateTransfer(id: string, data: TransferUpdate): Promise<ActionResult<Transfer>> {
  return toResult(() => backendFetch<Transfer>(transferPath(id), { method: "PATCH", body: data }));
}

export async function deleteTransfer(id: string): Promise<ActionResult<void>> {
  return toResult(() => backendFetch<void>(transferPath(id), { method: "DELETE" }));
}
