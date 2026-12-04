"use client";

import { useChat } from "@ai-sdk/react";
import { SparklesIcon, SquarePenIcon } from "lucide-react";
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
  Separator,
  SidebarTrigger,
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

const COPY: Record<ChatMode, { emptyTitle: string; emptyDescription: string }> = {
  live: {
    emptyTitle: "How can I help?",
    emptyDescription:
      "Ask about your money, tell me something to remember, set a reminder, or plan your calendar. Try “How much did I spend this month?”",
  },
  demo: {
    emptyTitle: "What should we build?",
    emptyDescription: "The agent can read your code, run commands and make changes. Press send to start.",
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
    <div className="flex h-dvh flex-col">
      <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4 sm:px-6">
        <SidebarTrigger className="-ml-1.5" />
        <Separator orientation="vertical" className="mr-1 data-[orientation=vertical]:h-4" />
        <h1 className="min-w-0 flex-1 truncate text-sm font-semibold tracking-tight">{title}</h1>
        <ChatModeToggle mode={mode} onModeChange={onModeChange} />
        <ThreadList threads={threads} currentId={threadId} />
        <Button asChild variant="ghost" size="icon" aria-label="New chat" title="New chat">
          {/* Not prefetched: visiting "/" is what creates a new conversation id. */}
          <Link href="/" prefetch={false}>
            <SquarePenIcon />
          </Link>
        </Button>
      </header>

      <div className="mx-auto flex min-h-0 w-full max-w-3xl flex-1 flex-col gap-4 px-4 pb-4 sm:px-8 sm:pb-6">
      <Conversation className="min-h-0 flex-1">
        <ConversationContent aria-busy={busy}>
          {messages.length === 0 ? (
            <ConversationEmptyState
              icon={
                <span className="flex size-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-sm">
                  <SparklesIcon className="size-5" />
                </span>
              }
              title={copy.emptyTitle}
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
    </div>
  );
}
