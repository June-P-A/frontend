import { DefaultChatTransport } from "ai";

import type { ChatMessage } from "./types";

const BACKEND_URL =
  process.env.NEXT_PUBLIC_BACKEND_URL ?? "http://localhost:8000";

/**
 * Streams the june-backend agent (AI SDK UI Message Stream protocol).
 *
 * The backend keeps each conversation under the chat id, so a request carries
 * only the newest message instead of the whole history. Answers to the
 * agent's questions go as `body.resume` (see `sendMessage(undefined, { body })`).
 */
export const backendTransport = new DefaultChatTransport<ChatMessage>({
  api: `${BACKEND_URL}/api/v1/chat/ui-stream`,
  prepareSendMessagesRequest: ({ id, messages, body }) => ({
    body: body?.resume
      ? { id, resume: body.resume }
      : { id, message: messages.at(-1) },
  }),
});
