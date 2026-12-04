"use client";

import type { ChatStatus } from "ai";

import {
  PromptInput,
  PromptInputBody,
  PromptInputFooter,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputTools,
} from "@/components";

type ChatComposerProps = {
  /** Text the textarea starts with. Remount (change `key`) to apply a new one. */
  defaultValue?: string;
  status: ChatStatus;
  /** Why typing is switched off, shown instead of the usual placeholder. */
  lockedReason?: string;
  onSend: (text: string) => void;
  onStop: () => void;
};

export function ChatComposer({ defaultValue, status, lockedReason, onSend, onStop }: Readonly<ChatComposerProps>) {
  return (
    <PromptInput
      onSubmit={({ text }) => {
        const trimmed = text.trim();
        if (trimmed) onSend(trimmed);
      }}
    >
      <PromptInputBody>
        <PromptInputTextarea
          defaultValue={defaultValue}
          placeholder={lockedReason ?? "Ask June…"}
          disabled={lockedReason !== undefined}
          aria-label="Message"
        />
      </PromptInputBody>
      <PromptInputFooter>
        <PromptInputTools>
          <p className="px-2 text-[11px] text-muted-foreground">
            <kbd className="font-sans">Enter</kbd> to send · <kbd className="font-sans">Shift + Enter</kbd> for a new line
          </p>
        </PromptInputTools>
        <PromptInputSubmit status={status} onStop={onStop} />
      </PromptInputFooter>
    </PromptInput>
  );
}
