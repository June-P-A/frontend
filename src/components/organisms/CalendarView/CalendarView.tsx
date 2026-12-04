"use client";

import {
  CalendarDaysIcon,
  CalendarPlusIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  PlugZapIcon,
  PlusIcon,
  SettingsIcon,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

import { EmptyState, EventItem, QueryErrorBanner, SectionHeader } from "@/components/molecules";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  Button,
  ButtonGroup,
  Card,
  Skeleton,
} from "@/components/ui";
import { useDeleteEvent, useEvents } from "@/hooks/calendar";
import { useGoogleStatus } from "@/hooks/connections";
import {
  addDays,
  fromDateInput,
  GOOGLE_CONNECT_URL,
  startOfDay,
  toDateInput,
  toLocalDateTime,
  type CalendarEvent,
  type GoogleStatus,
} from "@/lib/calendar";
import { cn } from "@/lib/utils";
import { EventFormDialog } from "../EventFormDialog";

const DAYS = 14;
const heading = new Intl.DateTimeFormat(undefined, { weekday: "long", day: "numeric", month: "long" });
const rangeLabel = new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short" });

/** The day an event starts on, on the user's clock. */
const dayOf = (event: CalendarEvent) => (event.all_day ? event.start : toDateInput(new Date(event.start)));

export function CalendarView({ initialStatus }: Readonly<{ initialStatus: GoogleStatus }>) {
  const status = useGoogleStatus(initialStatus);
  const connected = status.data?.connected ?? false;

  if (!status.data?.configured) return <NotConfigured />;
  if (!connected) return <NotConnected />;
  return <Agenda />;
}

function Agenda() {
  const [from, setFrom] = useState(() => startOfDay(new Date()));
  const range = useMemo(
    () => ({ start: toLocalDateTime(from), end: toLocalDateTime(addDays(from, DAYS)) }),
    [from],
  );
  const events = useEvents(range, true);
  const remove = useDeleteEvent();
  const [editing, setEditing] = useState<{ event?: CalendarEvent; date?: string } | null>(null);
  const [doomed, setDoomed] = useState<CalendarEvent | null>(null);
  // When the page was opened: enough to fade the events that are over.
  const [now] = useState(() => Date.now());

  const today = toDateInput(new Date(now));
  const days = useMemo(() => {
    const byDay = new Map<string, CalendarEvent[]>();
    for (const event of events.data ?? []) {
      const day = dayOf(event);
      byDay.set(day, [...(byDay.get(day) ?? []), event]);
    }
    return Array.from({ length: DAYS }, (_, index) => {
      const day = toDateInput(addDays(from, index));
      // All-day events first, then by start time.
      const items = (byDay.get(day) ?? []).sort(
        (a, b) => Number(b.all_day) - Number(a.all_day) || a.start.localeCompare(b.start),
      );
      return { day, items };
    });
  }, [events.data, from]);

  const isThisWeek = toDateInput(from) === today;
  const total = events.data?.length ?? 0;

  return (
    <div className="flex flex-col gap-6">
      <SectionHeader
        as="h1"
        title="Agenda"
        description={`${rangeLabel.format(from)} – ${rangeLabel.format(addDays(from, DAYS - 1))} · ${total} ${total === 1 ? "event" : "events"}`}
        action={
          <>
            <ButtonGroup>
              <Button variant="outline" size="icon" aria-label="Previous week" onClick={() => setFrom(addDays(from, -7))}>
                <ChevronLeftIcon />
              </Button>
              <Button variant="outline" disabled={isThisWeek} onClick={() => setFrom(startOfDay(new Date()))}>
                Today
              </Button>
              <Button variant="outline" size="icon" aria-label="Next week" onClick={() => setFrom(addDays(from, 7))}>
                <ChevronRightIcon />
              </Button>
            </ButtonGroup>
            <Button onClick={() => setEditing({})}>
              <PlusIcon data-icon="inline-start" /> New event
            </Button>
          </>
        }
      />

      <QueryErrorBanner queries={[events]} title="Couldn't load your calendar" />

      {events.isPending ? (
        <div className="flex flex-col gap-3">
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton key={index} className="h-20 rounded-xl" />
          ))}
        </div>
      ) : (
        <div className={cn("flex flex-col gap-1 transition-opacity", events.isPlaceholderData && "opacity-60")}>
          {days.map(({ day, items }) => (
            <section key={day} aria-label={heading.format(fromDateInput(day))}>
              <div className="sticky top-14 z-10 -mx-1 flex items-center justify-between bg-background/90 px-1 py-2 backdrop-blur">
                <h2 className={cn("text-sm font-medium", day === today ? "text-primary" : "text-muted-foreground")}>
                  {day === today && <span className="mr-1.5 inline-block size-1.5 rounded-full bg-primary align-middle" />}
                  {day === today ? "Today · " : ""}
                  {heading.format(fromDateInput(day))}
                </h2>
                <Button
                  variant="ghost"
                  size="icon-xs"
                  aria-label={`Add an event on ${heading.format(fromDateInput(day))}`}
                  onClick={() => setEditing({ date: day })}
                  className="text-muted-foreground"
                >
                  <PlusIcon />
                </Button>
              </div>
              {items.length > 0 ? (
                <Card className="mb-3 py-0">
                  <ul className="divide-y">
                    {items.map((event) => (
                      <EventItem
                        key={event.id}
                        event={event}
                        past={!event.all_day && new Date(event.end).getTime() < now}
                        onEdit={() => setEditing({ event })}
                        onDelete={() => setDoomed(event)}
                      />
                    ))}
                  </ul>
                </Card>
              ) : (
                <button
                  type="button"
                  onClick={() => setEditing({ date: day })}
                  className="mb-3 w-full rounded-lg border border-dashed px-4 py-2.5 text-left text-xs text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground"
                >
                  Nothing planned
                </button>
              )}
            </section>
          ))}
        </div>
      )}

      <p className="text-center text-xs text-muted-foreground">You can also ask June in chat to add or move events.</p>

      <EventFormDialog
        open={editing !== null}
        onOpenChange={(open) => !open && setEditing(null)}
        event={editing?.event}
        date={editing?.date}
      />

      <AlertDialog open={doomed !== null} onOpenChange={(open) => !open && !remove.isPending && setDoomed(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this event?</AlertDialogTitle>
            <AlertDialogDescription>
              “{doomed?.summary}” on {doomed?.when} will be removed from your Google Calendar.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={remove.isPending}>Keep it</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={remove.isPending}
              onClick={(event) => {
                event.preventDefault();
                if (doomed) remove.mutate(doomed.id, { onSuccess: () => setDoomed(null) });
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function NotConnected() {
  return (
    <EmptyState
      icon={CalendarPlusIcon}
      title="Connect your Google Calendar"
      description="See your agenda here and let June add, move and find time for events. Google opens in a new tab; come back here when it says you're connected."
      action={
        <Button asChild>
          <a href={GOOGLE_CONNECT_URL} target="_blank" rel="noreferrer">
            <CalendarDaysIcon data-icon="inline-start" /> Connect Google Calendar
          </a>
        </Button>
      }
    />
  );
}

function NotConfigured() {
  return (
    <EmptyState
      icon={PlugZapIcon}
      title="Google Calendar isn't set up"
      description="The backend needs a Google OAuth client first: set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in its .env and restart it."
      action={
        <Button variant="outline" asChild>
          <Link href="/settings/connections">
            <SettingsIcon data-icon="inline-start" /> Setup steps
          </Link>
        </Button>
      }
    />
  );
}
