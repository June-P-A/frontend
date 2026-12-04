import { DefaultChatTransport } from "ai";

import type { ChatMessage } from "./types";

/**
 * Streams the june-backend agent (AI SDK UI Message Stream protocol), through this app's own `/api/chat` route,
 * which checks the login and adds the service key. The browser never talks to the backend itself.
 *
 * The backend keeps each conversation under the chat id, so a request carries
 * only the newest message instead of the whole history. Answers to the
 * agent's questions go as `body.resume` (see `sendMessage(undefined, { body })`).
 */
export const backendTransport = new DefaultChatTransport<ChatMessage>({
  api: "/api/chat",
  prepareSendMessagesRequest: ({ id, messages, body }) => ({
    body: body?.resume ? { id, resume: body.resume } : { id, message: messages.at(-1) },
  }),
});
