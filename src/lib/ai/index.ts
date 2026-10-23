import { SCRIPT } from "./script";
import type { ChatMessage } from "./types";

export * from "./backend";
export * from "./script";
export * from "./transport";
export * from "./types";

export function getMessageText(message: ChatMessage) {
  return message.parts
    .map((part) => (part.type === "text" ? part.text : ""))
    .join("");
}

/** The scripted user prompt that follows the messages already sent, if any. */
export function getNextPrompt(messages: ChatMessage[]) {
  const sent = messages.filter((m) => m.role === "user").length;
  return SCRIPT[sent]?.user;
}
