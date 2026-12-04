"use client";

import { HistoryIcon } from "lucide-react";
import Link from "next/link";

import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui";
import type { ThreadSummary } from "@/lib/ai";
import { cn } from "@/lib/utils";

const formatDay = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" });

type ThreadListProps = {
  threads: ThreadSummary[];
  currentId: string;
};

/** The most recent conversations; picking one reopens it. */
export function ThreadList({ threads, currentId }: ThreadListProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="icon" aria-label="Past conversations" title="Past conversations">
          <HistoryIcon />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80">
        <DropdownMenuLabel>Recent conversations</DropdownMenuLabel>
        {threads.length === 0 ? (
          <p className="px-2 py-1.5 text-sm text-muted-foreground">Nothing here yet.</p>
        ) : (
          threads.map((thread) => (
            <DropdownMenuItem key={thread.id} asChild>
              <Link
                href={`/?thread=${encodeURIComponent(thread.id)}`}
                aria-current={thread.id === currentId ? "page" : undefined}
                className={cn("flex gap-3", thread.id === currentId && "bg-accent")}
              >
                <span className="truncate">{thread.title}</span>
                <span className="ml-auto shrink-0 text-xs text-muted-foreground">
                  {formatDay.format(new Date(thread.updated_at))}
                </span>
              </Link>
            </DropdownMenuItem>
          ))
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
