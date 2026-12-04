import { z } from "zod";

// The user's Google Calendar, as served by june-backend (`/calendar`, `/integrations/google`).

export type CalendarEvent = {
  id: string;
  summary: string;
  /** When it is on the user's clock, in words. */
  when: string;
  /** ISO 8601 on the user's clock, or a date (`YYYY-MM-DD`) for an all-day event. Google's end date is exclusive. */
  start: string;
  end: string;
  all_day: boolean;
  description: string | null;
  location: string | null;
  link: string | null;
};

export type FreeSlot = { when: string; start: string; end: string; minutes: number };

export type GoogleStatus = { configured: boolean; connected: boolean };

/** Times are local and without an offset (`2026-12-05T15:00:00`): the backend reads them on the user's clock. */
export type EventCreate = {
  summary: string;
  start: string;
  end: string;
  all_day: boolean;
  description: string | null;
  location: string | null;
};

/** Moving an event needs both `start` and `end`. */
export type EventUpdate = Partial<Omit<EventCreate, "all_day">>;

export type EventRange = { start: string; end: string };

export const eventFormSchema = z
  .object({
    summary: z.string().trim().min(1, "Give the event a title").max(200, "Use 200 characters or fewer"),
    all_day: z.boolean(),
    date: z.string().min(1, "Pick a day"),
    end_date: z.string(),
    start_time: z.string(),
    end_time: z.string(),
    location: z.string().trim().max(200, "Use 200 characters or fewer"),
    description: z.string().trim().max(2000, "Use 2000 characters or fewer"),
  })
  .superRefine((values, ctx) => {
    if (values.all_day) {
      if (values.end_date && values.end_date < values.date) {
        ctx.addIssue({ code: "custom", path: ["end_date"], message: "The last day can't be before the first" });
      }
      return;
    }
    if (!values.start_time) ctx.addIssue({ code: "custom", path: ["start_time"], message: "Pick a start time" });
    if (!values.end_time) ctx.addIssue({ code: "custom", path: ["end_time"], message: "Pick an end time" });
    if (values.start_time && values.end_time && values.end_time <= values.start_time) {
      ctx.addIssue({ code: "custom", path: ["end_time"], message: "It must end after it starts" });
    }
  });

export type EventFormValues = z.infer<typeof eventFormSchema>;

/** Opened in the browser: the backend sends the user to Google, and Google back to a "you can close this tab" page. */
export const GOOGLE_CONNECT_URL = `${(process.env.NEXT_PUBLIC_BACKEND_URL ?? "http://localhost:8000").replace(/\/$/, "")}/api/v1/integrations/google/connect`;

export const calendarKeys = {
  all: ["calendar"] as const,
  events: (range?: EventRange) => [...calendarKeys.all, "events", ...(range ? [range] : [])] as const,
  google: () => ["integrations", "google"] as const,
};

// ---- Local dates and times. Everything is on the browser's clock, which is assumed to be the user's. ----

const pad = (value: number) => String(value).padStart(2, "0");

/** `YYYY-MM-DD` on the local clock. */
export const toDateInput = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

/** `HH:MM` on the local clock. */
export const toTimeInput = (date: Date) => `${pad(date.getHours())}:${pad(date.getMinutes())}`;

/** A local time without an offset, as the backend's `LocalDateTime` expects. */
export const toLocalDateTime = (date: Date) => `${toDateInput(date)}T${toTimeInput(date)}:00`;

/** Midnight at the start of a local `YYYY-MM-DD`. */
export const fromDateInput = (value: string) => {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
};

export const addDays = (date: Date, days: number) => {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
};

export const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());

/** The event as form values. An all-day event's exclusive end becomes the last day it covers. */
export function eventToForm(event: CalendarEvent): EventFormValues {
  if (event.all_day) {
    return {
      summary: event.summary,
      all_day: true,
      date: event.start,
      end_date: toDateInput(addDays(fromDateInput(event.end), -1)),
      start_time: "",
      end_time: "",
      location: event.location ?? "",
      description: event.description ?? "",
    };
  }
  const start = new Date(event.start);
  const end = new Date(event.end);
  return {
    summary: event.summary,
    all_day: false,
    date: toDateInput(start),
    end_date: "",
    start_time: toTimeInput(start),
    end_time: toTimeInput(end),
    location: event.location ?? "",
    description: event.description ?? "",
  };
}

/** The `start` and `end` to send. An all-day event ends the day after its last day, as Google expects. */
export function formSpan(values: EventFormValues): { start: string; end: string } {
  if (values.all_day) {
    const last = values.end_date || values.date;
    return { start: `${values.date}T00:00:00`, end: `${toDateInput(addDays(fromDateInput(last), 1))}T00:00:00` };
  }
  return { start: `${values.date}T${values.start_time}:00`, end: `${values.date}T${values.end_time}:00` };
}
