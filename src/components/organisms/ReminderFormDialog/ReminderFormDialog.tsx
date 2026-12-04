"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";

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
  Spinner,
  Textarea,
  ToggleGroup,
  ToggleGroupItem,
} from "@/components/ui";
import { useCreateReminder } from "@/hooks/reminders";
import { applyFieldErrors } from "@/hooks/use-action-mutation";
import { REPEATS, reminderFormSchema, type ReminderFormValues } from "@/lib/reminders";
import { fromDateTimeInput, NEW_REMINDER_TIMES, toDateTimeInput } from "@/lib/reminders/when";

const FIELDS = ["text", "due_at", "repeat"] as const;

type ReminderFormDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Telegram isn't set up, so the reminder will be saved but not sent. */
  undeliverable?: boolean;
};

export function ReminderFormDialog({ open, onOpenChange, undeliverable }: Readonly<ReminderFormDialogProps>) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>New reminder</DialogTitle>
          <DialogDescription>
            {undeliverable
              ? "Telegram isn't set up yet, so this will be saved but not sent."
              : "June sends it to your Telegram at the time you pick."}
          </DialogDescription>
        </DialogHeader>
        {open && <ReminderForm onDone={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  );
}

function ReminderForm({ onDone }: Readonly<{ onDone: () => void }>) {
  const create = useCreateReminder();
  const form = useForm<ReminderFormValues>({
    resolver: zodResolver(reminderFormSchema),
    defaultValues: { text: "", due_at: toDateTimeInput(NEW_REMINDER_TIMES[0].at(new Date())), repeat: "once" },
  });
  const { control, formState, register, setValue } = form;
  const error = (name: (typeof FIELDS)[number]) => formState.errors[name]?.message;

  function onSubmit(values: ReminderFormValues) {
    create.mutate(
      {
        text: values.text,
        due_at: fromDateTimeInput(values.due_at),
        repeat: values.repeat === "once" ? null : values.repeat,
      },
      { onSuccess: onDone, onError: (failure) => applyFieldErrors(failure, form.setError, FIELDS) },
    );
  }

  return (
    <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4">
      <FormField id="reminder-text" label="Remind me to" error={error("text")}>
        <Textarea
          id="reminder-text"
          rows={2}
          maxLength={500}
          placeholder="e.g. Pay the electricity bill"
          aria-invalid={!!error("text")}
          autoFocus
          {...register("text")}
        />
      </FormField>

      <FormField id="reminder-due" label="When" error={error("due_at")}>
        <Input
          id="reminder-due"
          type="datetime-local"
          min={toDateTimeInput(new Date())}
          aria-invalid={!!error("due_at")}
          {...register("due_at")}
        />
        <div className="flex flex-wrap gap-1.5">
          {NEW_REMINDER_TIMES.map((option) => (
            <Button
              key={option.label}
              type="button"
              variant="outline"
              size="xs"
              onClick={() => setValue("due_at", toDateTimeInput(option.at(new Date())), { shouldValidate: true })}
            >
              {option.label}
            </Button>
          ))}
        </div>
      </FormField>

      <FormField id="reminder-repeat" label="Repeat" error={error("repeat")}>
        <Controller
          control={control}
          name="repeat"
          render={({ field }) => (
            <ToggleGroup
              id="reminder-repeat"
              type="single"
              variant="outline"
              size="sm"
              value={field.value}
              // A single toggle group can be emptied; keep a choice.
              onValueChange={(value) => value && field.onChange(value)}
              className="w-full"
            >
              {REPEATS.map((item) => (
                <ToggleGroupItem key={item.value} value={item.value} className="flex-1">
                  {item.label}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          )}
        />
      </FormField>

      <DialogFooter>
        <DialogClose asChild>
          <Button type="button" variant="outline" disabled={create.isPending}>
            Cancel
          </Button>
        </DialogClose>
        <Button type="submit" disabled={create.isPending}>
          {create.isPending && <Spinner data-icon="inline-start" />}
          Set reminder
        </Button>
      </DialogFooter>
    </form>
  );
}
