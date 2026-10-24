"use client";

import { useChat } from "@ai-sdk/react";
import { MessageCircleDashedIcon, RotateCwIcon, WalletIcon } from "lucide-react";
import Link from "next/link";

import {
  Button,
  ChatComposer,
  ChatMessage,
  ChatModeToggle,
  Conversation,
  ConversationContent,
  ConversationEmptyState,
  ConversationScrollButton,
} from "@/components";
import {
  backendTransport,
  getNextPrompt,
  scriptedTransport,
  type ChatMessage as ChatMessageData,
  type ChatMode,
} from "@/lib/ai";

const COPY: Record<
  ChatMode,
  { subtitle: string; emptyDescription: string }
> = {
  live: {
    subtitle: "Ask the June agent to work something out.",
    emptyDescription:
      "The agent can add, subtract, multiply and divide using its calculator tools. Try “What is 12 times 7, plus 5?”",
  },
  demo: {
    subtitle: "Ask the agent to change your code.",
    emptyDescription:
      "The agent can read your code, run commands and make changes. Press send to start.",
  },
};

type ChatSessionProps = {
  mode: ChatMode;
  onModeChange: (mode: ChatMode) => void;
};

/** One conversation. Remounted (by `key`) whenever the mode changes. */
export function ChatSession({ mode, onModeChange }: ChatSessionProps) {
  const { messages, sendMessage, setMessages, status, stop, error, clearError } =
    useChat<ChatMessageData>({
      transport: mode === "live" ? backendTransport : scriptedTransport,
    });

  const busy = status === "submitted" || status === "streaming";
  const sentCount = messages.filter((m) => m.role === "user").length;
  const copy = COPY[mode];

  function reset() {
    stop();
    clearError();
    setMessages([]);
  }

  return (
    <div className="mx-auto flex h-dvh w-full max-w-3xl flex-col gap-4 p-4 sm:p-8">
      <header className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="font-medium">New Thread</h1>
          <p className="text-sm text-muted-foreground">{copy.subtitle}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button asChild variant="ghost" size="sm">
            <Link href="/finance">
              <WalletIcon data-icon="inline-start" /> Finance
            </Link>
          </Button>
          <ChatModeToggle mode={mode} onModeChange={onModeChange} />
          <Button
            variant="outline"
            size="icon"
            aria-label="Reset conversation"
            title="Reset"
            onClick={reset}
            disabled={messages.length === 0 && !error}
          >
            <RotateCwIcon />
          </Button>
        </div>
      </header>

      <Conversation className="min-h-0 flex-1">
        <ConversationContent aria-busy={busy}>
          {messages.length === 0 ? (
            <ConversationEmptyState
              icon={<MessageCircleDashedIcon className="size-6" />}
              title="What should we build?"
              description={copy.emptyDescription}
            />
          ) : (
            messages.map((message) => (
              <ChatMessage
                key={message.id}
                message={message}
                streaming={busy && message === messages.at(-1)}
              />
            ))
          )}
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>

      {error && (
        <p
          role="alert"
          className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
        >
          {mode === "live"
            ? "Couldn’t get a reply from the June backend. Check that it is running (uv run fastapi dev) and try again."
            : "Something went wrong. Reset the conversation and try again."}
        </p>
      )}

      <ChatComposer
        // Remount after each send/reset so the next scripted prompt is prefilled
        // (demo) or the box is cleared (live).
        key={sentCount}
        defaultValue={mode === "demo" ? getNextPrompt(messages) : undefined}
        status={status}
        onSend={(text) => {
          if (!busy) void sendMessage({ text });
        }}
        onStop={stop}
      />
    </div>
  );
}
