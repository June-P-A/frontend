"use client";

import { useChat } from "@ai-sdk/react";
import { MessageCircleDashedIcon, SlidersHorizontalIcon, SquarePenIcon, WalletIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import {
  Button,
  ChatComposer,
  ChatMessage,
  ChatModeToggle,
  Conversation,
  ConversationContent,
  ConversationEmptyState,
  ConversationScrollButton,
  ThreadList,
} from "@/components";
import {
  backendTransport,
  describeChatError,
  getNextPrompt,
  scriptedTransport,
  waitingApprovals,
  type ApprovalAnswer,
  type ChatMessage as ChatMessageData,
  type ChatMode,
  type ThreadSummary,
} from "@/lib/ai";

const COPY: Record<
  ChatMode,
  { subtitle: string; emptyDescription: string }
> = {
  live: {
    subtitle: "Ask June about your money, or just chat.",
    emptyDescription:
      "June can look up your accounts and spending, and record a transaction. Try “How much did I spend this month?”",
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
  /** The backend keeps the conversation under this id (it comes from the URL). */
  threadId: string;
  initialMessages: ChatMessageData[];
  threads: ThreadSummary[];
};

/** One conversation. Remounted (by `key`) whenever the thread or the mode changes. */
export function ChatSession({ mode, onModeChange, threadId, initialMessages, threads }: ChatSessionProps) {
  const router = useRouter();
  const live = mode === "live";
  const { messages, sendMessage, status, stop, error } =
    useChat<ChatMessageData>({
      id: threadId,
      // The demo plays a script, so it doesn't show the saved conversation.
      messages: live ? initialMessages : undefined,
      transport: live ? backendTransport : scriptedTransport,
      // Re-read the server data, so a new conversation shows up in the history.
      onFinish: () => {
        if (live) router.refresh();
      },
    });

  const busy = status === "submitted" || status === "streaming";

  // Questions the agent is waiting on. All of them are answered in one request.
  const waiting = waitingApprovals(messages);
  const [picked, setPicked] = useState<Record<string, ApprovalAnswer>>({});

  function answer(interruptId: string, choice: ApprovalAnswer) {
    if (busy) return;
    const next = { ...picked, [interruptId]: choice };
    if (waiting.every((item) => item.interruptId in next)) {
      setPicked({});
      void sendMessage(undefined, { body: { resume: next } });
    } else {
      setPicked(next);
    }
  }
  const sentCount = messages.filter((m) => m.role === "user").length;
  const copy = COPY[mode];
  const title = threads.find((thread) => thread.id === threadId)?.title ?? "New chat";

  return (
    <div className="mx-auto flex h-dvh w-full max-w-3xl flex-col gap-4 p-4 sm:p-8">
      <header className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="truncate font-medium">{title}</h1>
          <p className="text-sm text-muted-foreground">{copy.subtitle}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button asChild variant="ghost" size="sm">
            <Link href="/settings/models">
              <SlidersHorizontalIcon data-icon="inline-start" /> Models
            </Link>
          </Button>
          <Button asChild variant="ghost" size="sm">
            <Link href="/finance">
              <WalletIcon data-icon="inline-start" /> Finance
            </Link>
          </Button>
          <ChatModeToggle mode={mode} onModeChange={onModeChange} />
          <ThreadList threads={threads} currentId={threadId} />
          <Button asChild variant="outline" size="icon" aria-label="New chat" title="New chat">
            {/* Not prefetched: visiting "/" is what creates a new conversation id. */}
            <Link href="/" prefetch={false}>
              <SquarePenIcon />
            </Link>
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
                chosen={picked}
                approvalsDisabled={busy}
                onAnswer={answer}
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
            ? describeChatError(error)
            : "Something went wrong. Reset the conversation and try again."}
        </p>
      )}

      <ChatComposer
        // Remount after each send/reset so the next scripted prompt is prefilled
        // (demo) or the box is cleared (live).
        key={sentCount}
        defaultValue={mode === "demo" ? getNextPrompt(messages) : undefined}
        status={status}
        lockedReason={
          waiting.length > 0 ? "Approve or reject the action above to continue" : undefined
        }
        onSend={(text) => {
          if (!busy) void sendMessage({ text });
        }}
        onStop={stop}
      />
    </div>
  );
}
