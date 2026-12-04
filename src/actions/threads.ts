"use server";

import { backendFetch, toResult } from "@/lib/api/api.server";
import type { ActionResult } from "@/lib/api";

/** Deletes the conversation and everything saved with it. Refused while June is still answering in it. */
export async function deleteThread(id: string): Promise<ActionResult<void>> {
  return toResult(() => backendFetch<void>(`/threads/${encodeURIComponent(id)}`, { method: "DELETE" }));
}
