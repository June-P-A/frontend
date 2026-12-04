"use client";

import { BellIcon, BellOffIcon, HistoryIcon, PlusIcon, TriangleAlertIcon } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

import { EmptyState, QueryErrorBanner, ReminderItem, SectionHeader } from "@/components/molecules";
import {
  Alert,
  AlertDescription,
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertTitle,
  Badge,
  Button,
  Card,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui";
import { useDelivery } from "@/hooks/connections";
import { useCancelReminder, useReminders, useSnoozeReminder } from "@/hooks/reminders";
import type { Delivery, Reminder } from "@/lib/reminders";
import { dayGroup, type DayGroup } from "@/lib/reminders/when";
import { ReminderFormDialog } from "../ReminderFormDialog";

const GROUPS: DayGroup[] = ["Overdue", "Today", "Tomorrow", "This week", "Later"];

type RemindersViewProps = { initial: { reminders: Reminder[]; delivery: Delivery } };

export function RemindersView({ initial }: Readonly<RemindersViewProps>) {
  const reminders = useReminders(initial.reminders);
  const delivery = useDelivery(initial.delivery);
  const snooze = useSnoozeReminder();
  const cancel = useCancelReminder();
  const [adding, setAdding] = useState(false);
  const [doomed, setDoomed] = useState<Reminder | null>(null);

  const { upcoming, history } = useMemo(() => {
    const all = reminders.data ?? [];
    const byDue = (a: Reminder, b: Reminder) => a.due_at.localeCompare(b.due_at);
    return {
      // "sending" is still on its way, so it stays with the upcoming ones.
      upcoming: all.filter((item) => item.status === "pending" || item.status === "sending").sort(byDue),
      history: all.filter((item) => item.status !== "pending" && item.status !== "sending").sort((a, b) => byDue(b, a)),
    };
  }, [reminders.data]);

  const grouped = useMemo(() => {
    const now = new Date();
    const groups = new Map<DayGroup, Reminder[]>();
    for (const reminder of upcoming) {
      const group = dayGroup(new Date(reminder.due_at), now);
      groups.set(group, [...(groups.get(group) ?? []), reminder]);
    }
    return GROUPS.filter((group) => groups.has(group)).map((group) => [group, groups.get(group)!] as const);
  }, [upcoming]);

  const busyId = (snooze.isPending && snooze.variables?.id) || (cancel.isPending && cancel.variables) || null;
  const undeliverable = delivery.data?.configured === false;

  const item = (reminder: Reminder) => (
    <ReminderItem
      key={reminder.id}
      reminder={reminder}
      busy={busyId === reminder.id}
      onSnooze={(until) => snooze.mutate({ id: reminder.id, until })}
      onCancel={() => setDoomed(reminder)}
    />
  );

  return (
    <div className="flex flex-col gap-6">
      <SectionHeader
        as="h1"
        title="Reminders"
        description="June sends these to your Telegram. Ask in chat, or set one here."
        action={
          <Button onClick={() => setAdding(true)}>
            <PlusIcon data-icon="inline-start" /> New reminder
          </Button>
        }
      />

      {undeliverable && (
        <Alert className="border-amber-300 bg-amber-50/60 text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
          <TriangleAlertIcon />
          <AlertTitle>Telegram isn&rsquo;t set up, so reminders are saved but not sent</AlertTitle>
          <AlertDescription className="text-current/80">
            <p>
              Set <code className="font-mono text-xs">TELEGRAM_BOT_TOKEN</code> and{" "}
              <code className="font-mono text-xs">TELEGRAM_CHAT_ID</code> in the backend&rsquo;s{" "}
              <code className="font-mono text-xs">.env</code>, then restart it.{" "}
              <Link href="/settings/connections" className="font-medium underline underline-offset-4">
                How to connect Telegram
              </Link>
            </p>
          </AlertDescription>
        </Alert>
      )}

      <QueryErrorBanner queries={[reminders]} title="Couldn't load your reminders" />

      <Tabs defaultValue="upcoming" className="gap-4">
        <TabsList>
          <TabsTrigger value="upcoming">
            <BellIcon /> Upcoming
            {upcoming.length > 0 && (
              <Badge variant="secondary" className="ml-0.5 h-4 min-w-4 px-1 font-mono text-[10px]">
                {upcoming.length}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="history">
            <HistoryIcon /> History
          </TabsTrigger>
        </TabsList>

        <TabsContent value="upcoming" className="flex flex-col gap-5">
          {grouped.length === 0 ? (
            <EmptyState
              icon={BellOffIcon}
              title="Nothing coming up"
              description="Try “remind me to call mum every Sunday at 6pm” in chat."
              action={
                <Button variant="outline" onClick={() => setAdding(true)}>
                  <PlusIcon data-icon="inline-start" /> New reminder
                </Button>
              }
            />
          ) : (
            grouped.map(([group, items]) => (
              <section key={group} className="flex flex-col gap-2">
                <h2 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{group}</h2>
                <Card className="py-0">
                  <ul className="divide-y">{items.map(item)}</ul>
                </Card>
              </section>
            ))
          )}
        </TabsContent>

        <TabsContent value="history">
          {history.length === 0 ? (
            <EmptyState icon={HistoryIcon} title="No history yet" description="Sent and cancelled reminders show up here." />
          ) : (
            <Card className="py-0">
              <ul className="divide-y">{history.map(item)}</ul>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      <ReminderFormDialog open={adding} onOpenChange={setAdding} undeliverable={undeliverable} />

      <AlertDialog open={doomed !== null} onOpenChange={(open) => !open && !cancel.isPending && setDoomed(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel this reminder?</AlertDialogTitle>
            <AlertDialogDescription>
              “{doomed?.text}” won&rsquo;t be sent{doomed?.repeat ? ", now or again" : ""}. It stays in your history.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={cancel.isPending}>Keep it</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={cancel.isPending}
              onClick={(event) => {
                event.preventDefault();
                if (doomed) cancel.mutate(doomed.id, { onSuccess: () => setDoomed(null) });
              }}
            >
              Cancel reminder
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
