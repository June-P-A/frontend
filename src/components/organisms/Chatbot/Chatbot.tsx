"use client";

import { useChat } from "@ai-sdk/react";
import { MessageCircleDashedIcon, RotateCwIcon } from "lucide-react";

import {
  Button,
  ChatComposer,
  ChatMessage,
  Conversation,
  ConversationContent,
  ConversationEmptyState,
  ConversationScrollButton,
} from "@/components";
import {
  getNextPrompt,
  scriptedTransport,
  type ChatMessage as ChatMessageData,
} from "@/lib/ai";

export function Chatbot() {
  const { messages, sendMessage, setMessages, status, stop } =
    useChat<ChatMessageData>({ transport: scriptedTransport });

  const busy = status === "submitted" || status === "streaming";
  const sentCount = messages.filter((m) => m.role === "user").length;

  function reset() {
    stop();
    setMessages([]);
  }

  return (
    <div className="mx-auto flex h-dvh w-full max-w-3xl flex-col gap-4 p-4 sm:p-8">
      <header className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="font-medium">New Thread</h1>
          <p className="text-sm text-muted-foreground">
            Ask the agent to change your code.
          </p>
        </div>
        <Button
          variant="outline"
          size="icon"
          aria-label="Reset conversation"
          title="Reset"
          onClick={reset}
          disabled={messages.length === 0}
        >
          <RotateCwIcon />
        </Button>
      </header>

      <Conversation className="min-h-0 flex-1">
        <ConversationContent aria-busy={busy}>
          {messages.length === 0 ? (
            <ConversationEmptyState
              icon={<MessageCircleDashedIcon className="size-6" />}
              title="What should we build?"
              description="The agent can read your code, run commands and make changes. Press send to start."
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

      <ChatComposer
        // Remount after each send/reset so the next scripted prompt is prefilled.
        key={sentCount}
        defaultValue={getNextPrompt(messages)}
        status={status}
        onSend={(text) => {
          if (!busy) void sendMessage({ text });
        }}
        onStop={stop}
      />
    </div>
  );
}
