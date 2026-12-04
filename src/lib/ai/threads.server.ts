import "server-only";

import { backendFetch, toResult } from "@/lib/finance/api.server";
import type { ActionResult } from "@/lib/finance";

import type { ChatMessage } from "./types";
import type { ThreadSummary } from "./threads";

export function listThreads(): Promise<ActionResult<ThreadSummary[]>> {
  return toResult(() => backendFetch<ThreadSummary[]>("/threads"));
}

/** The saved conversation, ready for `useChat`. A thread with no messages yet is `not_found`. */
export function getThreadMessages(threadId: string): Promise<ActionResult<ChatMessage[]>> {
  return toResult(() => backendFetch<ChatMessage[]>(`/threads/${encodeURIComponent(threadId)}/messages`));
}
