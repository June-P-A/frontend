"use server";

import { backendFetch, toResult } from "@/lib/api/api.server";
import type { ActionResult } from "@/lib/api";
import type { Delivery, Reminder, ReminderCreate } from "@/lib/reminders";

const path = (id: string) => `/reminders/${encodeURIComponent(id)}`;

/** Every reminder, whatever its status: the page splits them into upcoming and history. */
export async function listReminders(): Promise<ActionResult<Reminder[]>> {
  return toResult(() => backendFetch<Reminder[]>("/reminders", { query: { limit: 100 } }));
}

export async function createReminder(data: ReminderCreate): Promise<ActionResult<Reminder>> {
  return toResult(() => backendFetch<Reminder>("/reminders", { method: "POST", body: data }));
}

/** `until` is a local time without an offset. */
export async function snoozeReminder(id: string, until: string): Promise<ActionResult<Reminder>> {
  return toResult(() => backendFetch<Reminder>(`${path(id)}/snooze`, { method: "POST", body: { until } }));
}

/** The reminder is kept, as cancelled. */
export async function cancelReminder(id: string): Promise<ActionResult<Reminder>> {
  return toResult(() => backendFetch<Reminder>(path(id), { method: "DELETE" }));
}

/** Whether reminders can be sent: a Telegram bot and chat are set up for the backend. */
export async function getDelivery(): Promise<ActionResult<Delivery>> {
  return toResult(() => backendFetch<Delivery>("/reminders/delivery"));
}

export async function testDelivery(): Promise<ActionResult<void>> {
  return toResult(() => backendFetch<void>("/reminders/delivery/test", { method: "POST" }));
}
