"use server";

import { backendFetch, toResult } from "@/lib/finance/api.server";
import type { ActionResult, Card, CardCreate, CardUpdate } from "@/lib/finance";

const path = (id: string) => `/cards/${encodeURIComponent(id)}`;

export async function listCards(): Promise<ActionResult<Card[]>> {
  return toResult(() => backendFetch<Card[]>("/cards"));
}

export async function createCard(data: CardCreate): Promise<ActionResult<Card>> {
  return toResult(() => backendFetch<Card>("/cards", { method: "POST", body: data }));
}

export async function updateCard(id: string, data: CardUpdate): Promise<ActionResult<Card>> {
  return toResult(() => backendFetch<Card>(path(id), { method: "PATCH", body: data }));
}
