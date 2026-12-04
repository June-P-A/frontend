"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { SearchIcon } from "lucide-react";
import { useState } from "react";
import { Controller, useForm, useWatch, type UseFormReturn } from "react-hook-form";

import { FormField } from "@/components/molecules";
import {
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Label,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Spinner,
  Switch,
  Textarea,
} from "@/components/ui";
import { useCreateEvent, useFreeSlots, useUpdateEvent } from "@/hooks/calendar";
import { applyFieldErrors } from "@/hooks/use-action-mutation";
import { errorMessage } from "@/lib/api";
import {
  addDays,
  eventFormSchema,
  eventToForm,
  formSpan,
  fromDateInput,
  toDateInput,
  toTimeInput,
  type CalendarEvent,
  type EventFormValues,
  type EventUpdate,
} from "@/lib/calendar";

const FIELDS = ["summary", "date", "end_date", "start_time", "end_time", "location", "description"] as const;
const DURATIONS = [
  { label: "30 min", minutes: 30 },
  { label: "1 hour", minutes: 60 },
  { label: "2 hours", minutes: 120 },
];

type EventFormDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Edit this event; omit to add a new one. */
  event?: CalendarEvent;
  /** For a new event: the day it starts on (`YYYY-MM-DD`). */
  date?: string;
};

export function EventFormDialog({ open, onOpenChange, event, date }: Readonly<EventFormDialogProps>) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{event ? "Edit event" : "New event"}</DialogTitle>
          <DialogDescription>In your own Google Calendar. No invitations are sent.</DialogDescription>
        </DialogHeader>
        {open && <EventForm event={event} date={date} onDone={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  );
}

/** The next whole hour, for a new event's default start. */
function nextHour(): Date {
  const next = new Date();
  next.setHours(next.getHours() + 1, 0, 0, 0);
  return next;
}

const plusMinutes = (time: string, minutes: number) => {
  const [hours, mins] = time.split(":").map(Number);
  const total = Math.min(hours * 60 + mins + minutes, 23 * 60 + 59);
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
};

const minutesBetween = (start: string, end: string) => {
  const toMinutes = (value: string) => {
    const [hours, mins] = value.split(":").map(Number);
    return hours * 60 + mins;
  };
  return Math.max(15, toMinutes(end) - toMinutes(start));
};

function defaults(event: CalendarEvent | undefined, date: string | undefined): EventFormValues {
  if (event) return eventToForm(event);
  const start = nextHour();
  const startTime = toTimeInput(start);
  return {
    summary: "",
    all_day: false,
    date: date ?? toDateInput(start),
    end_date: "",
    start_time: startTime,
    end_time: plusMinutes(startTime, 60),
    location: "",
    description: "",
  };
}

/** Only what changed. Moving it sends both times, as the backend needs. */
function changes(before: EventFormValues, after: EventFormValues): EventUpdate {
  const patch: EventUpdate = {};
  if (after.summary !== before.summary) patch.summary = after.summary;
  if (after.location !== before.location) patch.location = after.location || null;
  if (after.description !== before.description) patch.description = after.description || null;
  const moved = (["date", "end_date", "start_time", "end_time"] as const).some((key) => after[key] !== before[key]);
  if (moved) Object.assign(patch, formSpan(after));
  return patch;
}

function EventForm({ event, date, onDone }: Readonly<{ event?: CalendarEvent; date?: string; onDone: () => void }>) {
  const create = useCreateEvent();
  const update = useUpdateEvent();
  const saving = create.isPending || update.isPending;
  const [initial] = useState(() => defaults(event, date));
  const form = useForm<EventFormValues>({ resolver: zodResolver(eventFormSchema), defaultValues: initial });
  const { control, formState, register, setValue } = form;
  const allDay = useWatch({ control, name: "all_day" });
  const error = (name: (typeof FIELDS)[number]) => formState.errors[name]?.message;

  function onSubmit(values: EventFormValues) {
    const callbacks = {
      onSuccess: onDone,
      onError: (failure: unknown) => applyFieldErrors(failure, form.setError, FIELDS),
    };
    if (event) {
      const patch = changes(initial, values);
      if (Object.keys(patch).length === 0) return onDone();
      update.mutate({ id: event.id, data: patch }, callbacks);
      return;
    }
    create.mutate(
      {
        summary: values.summary,
        all_day: values.all_day,
        ...formSpan(values),
        location: values.location || null,
        description: values.description || null,
      },
      callbacks,
    );
  }

  return (
    <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4">
      <FormField id="event-summary" label="Title" error={error("summary")}>
        <Input
          id="event-summary"
          maxLength={200}
          placeholder="e.g. Dentist"
          aria-invalid={!!error("summary")}
          autoFocus
          {...register("summary")}
        />
      </FormField>

      <Controller
        control={control}
        name="all_day"
        render={({ field }) => (
          <Label className="flex items-center justify-between gap-3 font-normal">
            <span>
              All day
              {event && (
                <span className="block text-xs text-muted-foreground">Can&rsquo;t be changed after the event is made.</span>
              )}
            </span>
            <Switch checked={field.value} onCheckedChange={field.onChange} disabled={!!event} />
          </Label>
        )}
      />

      {allDay ? (
        <div className="grid grid-cols-2 gap-3">
          <FormField id="event-date" label="First day" error={error("date")}>
            <Input id="event-date" type="date" aria-invalid={!!error("date")} {...register("date")} />
          </FormField>
          <FormField id="event-end-date" label="Last day" error={error("end_date")} description="Leave empty for one day.">
            <Input id="event-end-date" type="date" aria-invalid={!!error("end_date")} {...register("end_date")} />
          </FormField>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-[1.4fr_1fr_1fr] gap-3">
            <FormField id="event-date" label="Day" error={error("date")}>
              <Input id="event-date" type="date" aria-invalid={!!error("date")} {...register("date")} />
            </FormField>
            <FormField id="event-start" label="Starts" error={error("start_time")}>
              <Input id="event-start" type="time" aria-invalid={!!error("start_time")} {...register("start_time")} />
            </FormField>
            <FormField id="event-end" label="Ends" error={error("end_time")}>
              <Input id="event-end" type="time" aria-invalid={!!error("end_time")} {...register("end_time")} />
            </FormField>
          </div>
          <div className="-mt-1 flex flex-wrap items-center gap-1.5">
            {DURATIONS.map((option) => (
              <Button
                key={option.minutes}
                type="button"
                variant="outline"
                size="xs"
                onClick={() =>
                  setValue("end_time", plusMinutes(form.getValues("start_time") || "09:00", option.minutes), {
                    shouldValidate: true,
                    shouldDirty: true,
                  })
                }
              >
                {option.label}
              </Button>
            ))}
            <FreeTimeFinder form={form} />
          </div>
        </>
      )}

      <FormField id="event-location" label="Location" error={error("location")}>
        <Input id="event-location" maxLength={200} placeholder="Optional" {...register("location")} />
      </FormField>

      <FormField id="event-description" label="Notes" error={error("description")}>
        <Textarea id="event-description" rows={3} maxLength={2000} placeholder="Optional" {...register("description")} />
      </FormField>

      <DialogFooter>
        <DialogClose asChild>
          <Button type="button" variant="outline" disabled={saving}>
            Cancel
          </Button>
        </DialogClose>
        <Button type="submit" disabled={saving}>
          {saving && <Spinner data-icon="inline-start" />}
          {event ? "Save changes" : "Add event"}
        </Button>
      </DialogFooter>
    </form>
  );
}

const slotTime = new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit" });

/** Looks up free time on the chosen day for the chosen length, and fills in the times picked. */
function FreeTimeFinder({ form }: Readonly<{ form: UseFormReturn<EventFormValues> }>) {
  const [open, setOpen] = useState(false);
  const slots = useFreeSlots();
  const [day, startTime, endTime] = useWatch({ control: form.control, name: ["date", "start_time", "end_time"] });
  const minutes = startTime && endTime ? minutesBetween(startTime, endTime) : 60;

  function search() {
    if (!day) return;
    slots.mutate({ start: `${day}T00:00:00`, end: `${toDateInput(addDays(fromDateInput(day), 1))}T00:00:00`, minutes });
  }

  function pick(start: string) {
    const from = toTimeInput(new Date(start));
    form.setValue("start_time", from, { shouldValidate: true, shouldDirty: true });
    form.setValue("end_time", plusMinutes(from, minutes), { shouldValidate: true, shouldDirty: true });
    setOpen(false);
  }

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) search();
      }}
    >
      <PopoverTrigger asChild>
        <Button type="button" variant="ghost" size="xs" disabled={!day}>
          <SearchIcon data-icon="inline-start" /> Find a free time
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-72">
        <p className="mb-2 text-xs text-muted-foreground">
          Free for {minutes} min on {day ? fromDateInput(day).toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "short" }) : "this day"}
        </p>
        {slots.isPending && (
          <p className="flex items-center gap-2 py-2 text-sm text-muted-foreground">
            <Spinner /> Looking at your calendar…
          </p>
        )}
        {slots.isError && <p className="py-2 text-sm text-destructive">{errorMessage(slots.error)}</p>}
        {slots.isSuccess &&
          (slots.data.length === 0 ? (
            <p className="py-2 text-sm text-muted-foreground">No free time that long that day.</p>
          ) : (
            <div className="flex max-h-56 flex-col gap-1 overflow-y-auto">
              {slots.data.map((slot) => (
                <Button
                  key={slot.start}
                  type="button"
                  variant="outline"
                  size="sm"
                  className="justify-between font-mono tabular-nums"
                  onClick={() => pick(slot.start)}
                >
                  <span>
                    {slotTime.format(new Date(slot.start))}–{slotTime.format(new Date(slot.end))}
                  </span>
                  <span className="text-xs text-muted-foreground">{Math.round(slot.minutes / 60 * 10) / 10} h free</span>
                </Button>
              ))}
            </div>
          ))}
      </PopoverContent>
    </Popover>
  );
}
