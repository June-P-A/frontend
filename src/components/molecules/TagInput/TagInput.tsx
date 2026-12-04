"use client";

import { XIcon } from "lucide-react";
import { useState, type KeyboardEvent } from "react";

import { Badge } from "@/components/ui";
import { cn } from "@/lib/utils";

type TagInputProps = {
  id?: string;
  value: string[];
  onChange: (tags: string[]) => void;
  max: number;
  maxLength: number;
  placeholder?: string;
  invalid?: boolean;
};

/** Tags as chips. Enter or a comma adds what was typed; Backspace in an empty box removes the last one. */
export function TagInput({ id, value, onChange, max, maxLength, placeholder, invalid }: Readonly<TagInputProps>) {
  const [draft, setDraft] = useState("");
  const full = value.length >= max;

  function add(raw: string) {
    const tag = raw.trim().replace(/^#/, "").slice(0, maxLength);
    setDraft("");
    if (!tag || full || value.some((item) => item.toLowerCase() === tag.toLowerCase())) return;
    onChange([...value, tag]);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      add(draft);
    } else if (event.key === "Backspace" && !draft && value.length) {
      onChange(value.slice(0, -1));
    }
  }

  return (
    <div
      aria-invalid={invalid || undefined}
      className={cn(
        "flex min-h-9 w-full flex-wrap items-center gap-1.5 rounded-md border border-input bg-transparent px-2 py-1.5 text-sm shadow-xs transition-[color,box-shadow] dark:bg-input/30",
        "focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50",
        "aria-invalid:border-destructive aria-invalid:ring-destructive/20",
      )}
    >
      {value.map((tag) => (
        <Badge key={tag} variant="secondary" className="gap-1 pr-1">
          #{tag}
          <button
            type="button"
            aria-label={`Remove ${tag}`}
            className="rounded-sm opacity-60 hover:opacity-100"
            onClick={() => onChange(value.filter((item) => item !== tag))}
          >
            <XIcon className="size-3" />
          </button>
        </Badge>
      ))}
      <input
        id={id}
        value={draft}
        disabled={full}
        maxLength={maxLength}
        placeholder={full ? `Up to ${max} tags` : placeholder}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={onKeyDown}
        onBlur={() => add(draft)}
        className="min-w-24 flex-1 bg-transparent outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed"
      />
    </div>
  );
}
