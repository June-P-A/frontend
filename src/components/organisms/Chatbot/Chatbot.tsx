"use client";

import { useState } from "react";

import type { ChatMode } from "@/lib/ai";

import { ChatSession } from "./ChatSession";

export function Chatbot() {
  const [mode, setMode] = useState<ChatMode>("live");

  // The key remounts the session, so switching mode starts a clean conversation.
  return <ChatSession key={mode} mode={mode} onModeChange={setMode} />;
}
