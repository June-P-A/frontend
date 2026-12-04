"use client";

import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";

import { createEvent, deleteEvent, disconnectGoogle, findFreeSlots, listEvents, updateEvent } from "@/actions/calendar";
import { type Patch, useActionMutation } from "@/hooks/use-action-mutation";
import { unwrap } from "@/lib/api";
import { calendarKeys, type EventRange, type EventUpdate } from "@/lib/calendar";

export function useEvents(range: EventRange, enabled: boolean) {
  return useQuery({
    queryKey: calendarKeys.events(range),
    queryFn: async () => unwrap(await listEvents(range)),
    enabled,
    placeholderData: keepPreviousData,
  });
}

export const useCreateEvent = () =>
  useActionMutation({
    action: createEvent,
    invalidate: [calendarKeys.events()],
    success: (event) => `Added “${event.summary}”`,
  });

export const useUpdateEvent = () =>
  useActionMutation({
    action: ({ id, data }: Patch<EventUpdate>) => updateEvent(id, data),
    invalidate: [calendarKeys.events()],
    success: (event) => `Updated “${event.summary}”`,
  });

export const useDeleteEvent = () =>
  useActionMutation({ action: deleteEvent, invalidate: [calendarKeys.events()], success: "Event deleted" });

export const useDisconnectGoogle = () =>
  useActionMutation<void, void>({
    action: () => disconnectGoogle(),
    invalidate: [calendarKeys.google(), calendarKeys.events()],
    success: "Google Calendar disconnected",
  });

/** Free time in a range; errors are shown where it is used rather than as a toast. */
export const useFreeSlots = () =>
  useMutation({
    mutationFn: async (query: EventRange & { minutes: number }) => unwrap(await findFreeSlots(query)),
  });
