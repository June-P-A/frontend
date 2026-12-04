"use client";

import { useQuery } from "@tanstack/react-query";

import { cancelReminder, createReminder, listReminders, snoozeReminder, testDelivery } from "@/actions/reminders";
import { useActionMutation } from "@/hooks/use-action-mutation";
import { unwrap } from "@/lib/api";
import { reminderKeys, type Reminder } from "@/lib/reminders";

export function useReminders(initialData?: Reminder[]) {
  return useQuery({
    queryKey: reminderKeys.list(),
    queryFn: async () => unwrap(await listReminders()),
    initialData,
    // Reminders go out in the background, so keep the statuses current while the page is open.
    refetchInterval: 60_000,
  });
}

export const useCreateReminder = () =>
  useActionMutation({
    action: createReminder,
    invalidate: [reminderKeys.list()],
    success: (reminder) => `I'll remind you ${reminder.due_local}`,
  });

export const useSnoozeReminder = () =>
  useActionMutation({
    action: ({ id, until }: { id: string; until: string }) => snoozeReminder(id, until),
    invalidate: [reminderKeys.list()],
    success: (reminder) => `Snoozed until ${reminder.due_local}`,
  });

export const useCancelReminder = () =>
  useActionMutation({ action: cancelReminder, invalidate: [reminderKeys.list()], success: "Reminder cancelled" });

export const useTestDelivery = () =>
  useActionMutation<void, void>({
    action: () => testDelivery(),
    invalidate: [],
    success: "Test message sent. Check Telegram.",
  });
