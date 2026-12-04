"use client";

import { ExternalLinkIcon, MapPinIcon, MoreHorizontalIcon, PencilIcon, Trash2Icon } from "lucide-react";

import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui";
import type { CalendarEvent } from "@/lib/calendar";
import { cn } from "@/lib/utils";

const time = new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit" });

type EventItemProps = {
  event: CalendarEvent;
  /** It has already ended, so it is shown faded. */
  past?: boolean;
  onEdit: () => void;
  onDelete: () => void;
};

export function EventItem({ event, past = false, onEdit, onDelete }: Readonly<EventItemProps>) {
  const start = new Date(event.start);
  const end = new Date(event.end);

  return (
    <li className={cn("group/event flex items-stretch gap-3 px-4 py-3", past && "opacity-60")}>
      <div className="flex w-20 shrink-0 flex-col items-end pt-0.5 text-right font-mono text-xs tabular-nums">
        {event.all_day ? (
          <span className="text-muted-foreground">All day</span>
        ) : (
          <>
            <span className="text-sm text-foreground">{time.format(start)}</span>
            <span className="text-muted-foreground">{time.format(end)}</span>
          </>
        )}
      </div>
      <span
        aria-hidden
        className={cn("w-1 shrink-0 rounded-full", event.all_day ? "bg-sky-500/70" : "bg-primary/70")}
      />
      <button type="button" onClick={onEdit} className="flex min-w-0 flex-1 flex-col gap-0.5 text-left">
        <span className="truncate text-sm font-medium">{event.summary}</span>
        {event.location && (
          <span className="flex items-center gap-1 truncate text-xs text-muted-foreground">
            <MapPinIcon className="size-3 shrink-0" aria-hidden />
            {event.location}
          </span>
        )}
        {event.description && <span className="line-clamp-1 text-xs text-muted-foreground">{event.description}</span>}
      </button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Options for ${event.summary}`}
            className="self-center opacity-100 sm:opacity-0 sm:group-hover/event:opacity-100 sm:group-focus-within/event:opacity-100 data-[state=open]:opacity-100"
          >
            <MoreHorizontalIcon />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={onEdit}>
            <PencilIcon /> Edit
          </DropdownMenuItem>
          {event.link && (
            <DropdownMenuItem asChild>
              <a href={event.link} target="_blank" rel="noreferrer">
                <ExternalLinkIcon /> Open in Google
              </a>
            </DropdownMenuItem>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onSelect={onDelete}>
            <Trash2Icon /> Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </li>
  );
}
