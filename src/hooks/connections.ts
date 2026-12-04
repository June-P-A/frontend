"use client";

import { useQuery } from "@tanstack/react-query";

import { getGoogleStatus } from "@/actions/calendar";
import { getDelivery } from "@/actions/reminders";
import { unwrap } from "@/lib/api";
import { calendarKeys, type GoogleStatus } from "@/lib/calendar";
import { reminderKeys, type Delivery } from "@/lib/reminders";

/** Whether Telegram is set up for reminders. */
export function useDelivery(initialData?: Delivery) {
  return useQuery({
    queryKey: reminderKeys.delivery(),
    queryFn: async () => unwrap(await getDelivery()),
    initialData,
    staleTime: 5 * 60_000,
  });
}

/** Whether Google Calendar is set up and connected. Checked again when the user comes back to the tab,
 *  e.g. from Google's consent page. */
export function useGoogleStatus(initialData?: GoogleStatus) {
  return useQuery({
    queryKey: calendarKeys.google(),
    queryFn: async () => unwrap(await getGoogleStatus()),
    initialData,
    staleTime: 0,
    refetchOnWindowFocus: "always",
  });
}
