"use client";

import { useState } from "react";

import type { ChatMessage, ChatMode, ThreadSummary } from "@/lib/ai";

import { ChatSession } from "./ChatSession";

type ChatbotProps = {
  threadId: string;
  initialMessages: ChatMessage[];
  threads: ThreadSummary[];
};

export function Chatbot({ threadId, initialMessages, threads }: ChatbotProps) {
  const [mode, setMode] = useState<ChatMode>("live");

  // The key remounts the session, so opening another thread or switching mode starts clean.
  return (
    <ChatSession
      key={`${threadId}:${mode}`}
      mode={mode}
      onModeChange={setMode}
      threadId={threadId}
      initialMessages={initialMessages}
      threads={threads}
    />
  );
}
