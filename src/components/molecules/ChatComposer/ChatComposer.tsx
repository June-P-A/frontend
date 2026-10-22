"use client";

import type { ChatStatus } from "ai";
import { GlobeIcon, PaperclipIcon, TelescopeIcon } from "lucide-react";

import {
  PromptInput,
  PromptInputActionMenu,
  PromptInputActionMenuContent,
  PromptInputActionMenuItem,
  PromptInputActionMenuTrigger,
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
  onSend: (text: string) => void;
  onStop: () => void;
};

export function ChatComposer({
  defaultValue,
  status,
  onSend,
  onStop,
}: ChatComposerProps) {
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
          placeholder="Ask the agent..."
          aria-label="Message"
        />
      </PromptInputBody>
      <PromptInputFooter>
        <PromptInputTools>
          <PromptInputActionMenu>
            <PromptInputActionMenuTrigger aria-label="Add context" />
            <PromptInputActionMenuContent className="w-48">
              <PromptInputActionMenuItem>
                <PaperclipIcon />
                Add Photos & Files
              </PromptInputActionMenuItem>
              <PromptInputActionMenuItem>
                <TelescopeIcon />
                Deep Research
              </PromptInputActionMenuItem>
              <PromptInputActionMenuItem>
                <GlobeIcon />
                Web Search
              </PromptInputActionMenuItem>
            </PromptInputActionMenuContent>
          </PromptInputActionMenu>
        </PromptInputTools>
        <PromptInputSubmit status={status} onStop={onStop} />
      </PromptInputFooter>
    </PromptInput>
  );
}
