"use server";

import { backendFetch, toResult } from "@/lib/finance/api.server";
import type { ActionResult, MoneySource, MoneySourceCreate, MoneySourceUpdate } from "@/lib/finance";

const path = (id: string) => `/money-sources/${encodeURIComponent(id)}`;

export async function listMoneySources(): Promise<ActionResult<MoneySource[]>> {
  return toResult(() => backendFetch<MoneySource[]>("/money-sources"));
}

export async function createMoneySource(data: MoneySourceCreate): Promise<ActionResult<MoneySource>> {
  return toResult(() => backendFetch<MoneySource>("/money-sources", { method: "POST", body: data }));
}

export async function updateMoneySource(id: string, data: MoneySourceUpdate): Promise<ActionResult<MoneySource>> {
  return toResult(() => backendFetch<MoneySource>(path(id), { method: "PATCH", body: data }));
}
