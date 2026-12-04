"use client";

import { AlarmClockIcon, BellIcon, CheckIcon, CircleAlertIcon, ClockIcon, RepeatIcon, XIcon } from "lucide-react";
import { useState } from "react";

import {
  Badge,
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Input,
  Popover,
  PopoverAnchor,
  PopoverContent,
} from "@/components/ui";
import { repeatLabel, type Reminder, type ReminderStatus } from "@/lib/reminders";
import { fromDateTimeInput, SNOOZE_TIMES, toDateTimeInput } from "@/lib/reminders/when";
import { toLocalDateTime } from "@/lib/calendar";
import { cn } from "@/lib/utils";

const time = new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit" });
const day = new Intl.DateTimeFormat(undefined, { weekday: "short", day: "numeric", month: "short" });

const STATUS: Record<ReminderStatus, { label: string; icon: typeof CheckIcon; className: string }> = {
  pending: { label: "Upcoming", icon: ClockIcon, className: "text-muted-foreground" },
  sending: { label: "Sending", icon: BellIcon, className: "text-sky-600 dark:text-sky-400" },
  sent: { label: "Sent", icon: CheckIcon, className: "text-emerald-600 dark:text-emerald-400" },
  failed: { label: "Not sent", icon: CircleAlertIcon, className: "text-destructive" },
  cancelled: { label: "Cancelled", icon: XIcon, className: "text-muted-foreground" },
};

type ReminderItemProps = {
  reminder: Reminder;
  busy?: boolean;
  onSnooze: (until: string) => void;
  onCancel: () => void;
};

export function ReminderItem({ reminder, busy, onSnooze, onCancel }: Readonly<ReminderItemProps>) {
  const [picking, setPicking] = useState(false);
  const [custom, setCustom] = useState("");
  const due = new Date(reminder.due_at);
  const pending = reminder.status === "pending";
  const status = STATUS[reminder.status];
  const StatusIcon = status.icon;

  return (
    <li className="group/reminder flex items-start gap-3 px-4 py-3">
      <div className="flex w-16 shrink-0 flex-col items-end pt-0.5 text-right">
        <span className={cn("font-mono text-sm tabular-nums", !pending && "text-muted-foreground")}>{time.format(due)}</span>
        <span className="text-[11px] text-muted-foreground">{day.format(due)}</span>
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <p className={cn("text-sm leading-snug", reminder.status === "cancelled" && "text-muted-foreground line-through")}>
          {reminder.text}
        </p>
        <div className="flex flex-wrap items-center gap-1.5">
          {reminder.repeat && (
            <Badge variant="secondary" className="gap-1 font-normal">
              <RepeatIcon /> {repeatLabel(reminder.repeat)}
            </Badge>
          )}
          {!pending && (
            <span className={cn("flex items-center gap-1 text-xs", status.className)}>
              <StatusIcon className="size-3.5" aria-hidden />
              {status.label}
              {reminder.late && reminder.status === "sent" && " · late"}
            </span>
          )}
        </div>
      </div>

      {pending && (
        <div className="flex shrink-0 items-center gap-1">
          <Popover open={picking} onOpenChange={setPicking}>
            <DropdownMenu>
              <PopoverAnchor asChild>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm" disabled={busy}>
                    <AlarmClockIcon data-icon="inline-start" /> Snooze
                  </Button>
                </DropdownMenuTrigger>
              </PopoverAnchor>
              <DropdownMenuContent align="end" className="w-44">
                <DropdownMenuLabel>Remind me again</DropdownMenuLabel>
                {SNOOZE_TIMES.map((option) => (
                  <DropdownMenuItem key={option.label} onSelect={() => onSnooze(toLocalDateTime(option.at(new Date())))}>
                    {option.label}
                  </DropdownMenuItem>
                ))}
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onSelect={() => {
                    setCustom(toDateTimeInput(new Date(Math.max(Date.now(), due.getTime()) + 3_600_000)));
                    setPicking(true);
                  }}
                >
                  Pick a time…
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <PopoverContent align="end" className="w-64">
              <form
                className="flex flex-col gap-2"
                onSubmit={(event) => {
                  event.preventDefault();
                  if (!custom) return;
                  onSnooze(fromDateTimeInput(custom));
                  setPicking(false);
                }}
              >
                <label htmlFor={`snooze-${reminder.id}`} className="text-xs font-medium">
                  Snooze until
                </label>
                <Input
                  id={`snooze-${reminder.id}`}
                  type="datetime-local"
                  value={custom}
                  min={toDateTimeInput(new Date())}
                  onChange={(event) => setCustom(event.target.value)}
                />
                <Button type="submit" size="sm" disabled={!custom}>
                  Snooze
                </Button>
              </form>
            </PopoverContent>
          </Popover>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Cancel reminder"
            title="Cancel reminder"
            disabled={busy}
            onClick={onCancel}
            className="text-muted-foreground hover:text-destructive"
          >
            <XIcon />
          </Button>
        </div>
      )}
    </li>
  );
}
