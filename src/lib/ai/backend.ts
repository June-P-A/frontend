import { DefaultChatTransport } from "ai";

import type { ChatMessage } from "./types";

const BACKEND_URL =
  process.env.NEXT_PUBLIC_BACKEND_URL ?? "http://localhost:8000";

/** Streams the june-backend agent (AI SDK UI Message Stream protocol). */
export const backendTransport = new DefaultChatTransport<ChatMessage>({
  api: `${BACKEND_URL}/api/v1/chat/ui-stream`,
});
