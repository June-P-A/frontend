"use server";

import { backendFetch, toResult } from "@/lib/finance/api.server";
import type {
  ActionResult,
  MoneySource,
  MoneySourceCreate,
  MoneySourceUpdate,
  SourceStatement,
  StatementQuery,
} from "@/lib/finance";

const path = (id: string) => `/money-sources/${encodeURIComponent(id)}`;

export async function listMoneySources(): Promise<ActionResult<MoneySource[]>> {
  return toResult(() => backendFetch<MoneySource[]>("/money-sources"));
}

export async function getMoneySource(id: string): Promise<ActionResult<MoneySource>> {
  return toResult(() => backendFetch<MoneySource>(path(id)));
}

/** The source's transactions, newest first, each with the balance before and after it. */
export async function getSourceStatement(id: string, query: StatementQuery): Promise<ActionResult<SourceStatement>> {
  return toResult(() => backendFetch<SourceStatement>(`${path(id)}/statement`, { query }));
}

/** Repair the kept balance from the ledger when the two have drifted apart. */
export async function recalculateBalance(id: string): Promise<ActionResult<MoneySource>> {
  return toResult(() => backendFetch<MoneySource>(`${path(id)}/recalculate-balance`, { method: "POST" }));
}

export async function createMoneySource(data: MoneySourceCreate): Promise<ActionResult<MoneySource>> {
  return toResult(() => backendFetch<MoneySource>("/money-sources", { method: "POST", body: data }));
}

export async function updateMoneySource(id: string, data: MoneySourceUpdate): Promise<ActionResult<MoneySource>> {
  return toResult(() => backendFetch<MoneySource>(path(id), { method: "PATCH", body: data }));
}

/** The full account number, to show on the user's own screen. Never passed to the AI. */
export async function revealAccountNumber(id: string): Promise<ActionResult<string>> {
  return toResult(async () => {
    const { account_number } = await backendFetch<{ account_number: string }>(`${path(id)}/account-number`);
    return account_number;
  });
}

/** Several at once, for account-number placeholders in a chat reply. Ids without a number are left out. */
export async function revealAccountNumbers(ids: string[]): Promise<ActionResult<Record<string, string>>> {
  const unique = [...new Set(ids)].slice(0, 20);
  const results = await Promise.all(unique.map(async (id) => [id, await revealAccountNumber(id)] as const));
  const numbers: Record<string, string> = {};
  for (const [id, result] of results) if (result.ok) numbers[id] = result.data;
  return { ok: true, data: numbers };
}
