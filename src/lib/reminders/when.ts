import { addDays, startOfDay, toLocalDateTime } from "@/lib/calendar";

// Quick choices for when a reminder is due, on the user's clock.

export type QuickTime = { label: string; at: (now: Date) => Date };

const at = (day: Date, hours: number, minutes = 0) => {
  const next = new Date(day);
  next.setHours(hours, minutes, 0, 0);
  return next;
};

const inMinutes = (minutes: number) => (now: Date) => {
  const next = new Date(now.getTime() + minutes * 60_000);
  next.setSeconds(0, 0);
  return next;
};

/** Tonight at 20:00, or tomorrow evening once that has passed. */
const tonight = (now: Date) => {
  const today = at(now, 20);
  return today > now ? today : at(addDays(startOfDay(now), 1), 20);
};

const tomorrowMorning = (now: Date) => at(addDays(startOfDay(now), 1), 9);

export const NEW_REMINDER_TIMES: QuickTime[] = [
  { label: "In 1 hour", at: inMinutes(60) },
  { label: "Tonight 20:00", at: tonight },
  { label: "Tomorrow 9:00", at: tomorrowMorning },
];

export const SNOOZE_TIMES: QuickTime[] = [
  { label: "10 minutes", at: inMinutes(10) },
  { label: "1 hour", at: inMinutes(60) },
  { label: "Tonight 20:00", at: tonight },
  { label: "Tomorrow 9:00", at: tomorrowMorning },
];

/** The value of an `<input type="datetime-local">`: local, to the minute. */
export const toDateTimeInput = (date: Date) => toLocalDateTime(date).slice(0, 16);

/** What the backend expects: a local time without an offset. */
export const fromDateTimeInput = (value: string) => (value.length === 16 ? `${value}:00` : value);

export type DayGroup = "Overdue" | "Today" | "Tomorrow" | "This week" | "Later";

export function dayGroup(due: Date, now = new Date()): DayGroup {
  const today = startOfDay(now);
  if (due < now) return "Overdue";
  if (due < addDays(today, 1)) return "Today";
  if (due < addDays(today, 2)) return "Tomorrow";
  if (due < addDays(today, 7)) return "This week";
  return "Later";
}
