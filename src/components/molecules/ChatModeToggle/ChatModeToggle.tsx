"use client";

import { Button, ButtonGroup } from "@/components";
import type { ChatMode } from "@/lib/ai";

const MODES: { value: ChatMode; label: string; hint: string }[] = [
  { value: "live", label: "Live", hint: "Talk to the June backend agent" },
  { value: "demo", label: "Demo", hint: "Play the scripted conversation" },
];

type ChatModeToggleProps = {
  mode: ChatMode;
  onModeChange: (mode: ChatMode) => void;
};

export function ChatModeToggle({ mode, onModeChange }: ChatModeToggleProps) {
  return (
    <ButtonGroup aria-label="Chat mode">
      {MODES.map(({ value, label, hint }) => (
        <Button
          key={value}
          type="button"
          size="sm"
          variant={mode === value ? "default" : "outline"}
          aria-pressed={mode === value}
          title={hint}
          onClick={() => onModeChange(value)}
        >
          {label}
        </Button>
      ))}
    </ButtonGroup>
  );
}
