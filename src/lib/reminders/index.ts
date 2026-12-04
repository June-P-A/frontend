import { z } from "zod";

// Reminders June sends to the user's Telegram, as served by june-backend (`/reminders`).

export type ReminderStatus = "pending" | "sending" | "sent" | "failed" | "cancelled";
export type Repeat = "daily" | "weekly" | "monthly" | "yearly";

export type Reminder = {
  id: string;
  text: string;
  due_at: string;
  /** When it is due on the user's clock, in words, e.g. "Friday 04 December 2026, 15:00 (+0530)". */
  due_local: string;
  repeat: Repeat | null;
  status: ReminderStatus;
  sent_at: string | null;
  /** It was sent after its time, e.g. because the backend was off. */
  late: boolean;
  created_at: string;
};

/** `due_at` is a local time without an offset: the backend reads it on the user's clock. */
export type ReminderCreate = { text: string; due_at: string; repeat: Repeat | null };

export type Delivery = { configured: boolean };

export const REPEATS: { value: Repeat | "once"; label: string }[] = [
  { value: "once", label: "Once" },
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
  { value: "monthly", label: "Monthly" },
  { value: "yearly", label: "Yearly" },
];

export const repeatLabel = (repeat: Repeat) => REPEATS.find((item) => item.value === repeat)?.label ?? repeat;

export const reminderFormSchema = z.object({
  text: z.string().trim().min(1, "Say what to remind you of").max(500, "Use 500 characters or fewer"),
  due_at: z
    .string()
    .min(1, "Pick a time")
    .refine((value) => new Date(value).getTime() > Date.now(), "Pick a time in the future"),
  repeat: z.enum(["once", "daily", "weekly", "monthly", "yearly"]),
});

export type ReminderFormValues = z.infer<typeof reminderFormSchema>;

export const reminderKeys = {
  all: ["reminders"] as const,
  list: () => [...reminderKeys.all, "list"] as const,
  delivery: () => [...reminderKeys.all, "delivery"] as const,
};
