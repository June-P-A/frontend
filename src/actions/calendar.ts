"use server";

import { backendFetch, toResult } from "@/lib/api/api.server";
import type { ActionResult } from "@/lib/api";
import type { CalendarEvent, EventCreate, EventRange, EventUpdate, FreeSlot, GoogleStatus } from "@/lib/calendar";

const path = (id: string) => `/calendar/events/${encodeURIComponent(id)}`;

export async function getGoogleStatus(): Promise<ActionResult<GoogleStatus>> {
  return toResult(() => backendFetch<GoogleStatus>("/integrations/google/status"));
}

/** Forgets the permission and cancels it with Google. */
export async function disconnectGoogle(): Promise<ActionResult<void>> {
  return toResult(() => backendFetch<void>("/integrations/google", { method: "DELETE" }));
}

/** Events in a range of at most 31 days. Times are local, without an offset. */
export async function listEvents(range: EventRange): Promise<ActionResult<CalendarEvent[]>> {
  return toResult(() => backendFetch<CalendarEvent[]>("/calendar/events", { query: { ...range, limit: 50 } }));
}

export async function createEvent(data: EventCreate): Promise<ActionResult<CalendarEvent>> {
  return toResult(() => backendFetch<CalendarEvent>("/calendar/events", { method: "POST", body: data }));
}

export async function updateEvent(id: string, data: EventUpdate): Promise<ActionResult<CalendarEvent>> {
  return toResult(() => backendFetch<CalendarEvent>(path(id), { method: "PATCH", body: data }));
}

export async function deleteEvent(id: string): Promise<ActionResult<void>> {
  return toResult(() => backendFetch<void>(path(id), { method: "DELETE" }));
}

/** Gaps of at least `minutes` within waking hours. */
export async function findFreeSlots(range: EventRange & { minutes: number }): Promise<ActionResult<FreeSlot[]>> {
  return toResult(() => backendFetch<FreeSlot[]>("/calendar/free-slots", { query: range }));
}
