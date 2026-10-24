"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ShieldCheckIcon } from "lucide-react";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Spinner,
} from "@/components/ui";
import { applyFieldErrors, useCreateCard, useMoneySources, useUpdateCard } from "@/hooks/finance";
import { cardFormSchema, orNull, type Card, type CardFormValues } from "@/lib/finance";

const FIELDS = ["source_id", "card_name", "last_four_digits", "expiry_month", "expiry_year", "description"] as const;
const NONE = "none";
const MONTHS = Array.from({ length: 12 }, (_, index) => String(index + 1).padStart(2, "0"));

function expiryYears(current?: number | null) {
  const thisYear = new Date().getFullYear();
  const years = Array.from({ length: 11 }, (_, index) => thisYear - 1 + index);
  if (current && !years.includes(current)) years.unshift(current);
  return years.map(String);
}

type CardFormDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Edit this card; omit to link a new one. */
  card?: Card;
  defaultSourceId?: string;
};

export function CardFormDialog({ open, onOpenChange, card, defaultSourceId }: CardFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{card ? "Edit card" : "Link debit card"}</DialogTitle>
          <DialogDescription>Cards spend from their money source and have no balance of their own.</DialogDescription>
        </DialogHeader>
        {open && <CardForm card={card} defaultSourceId={defaultSourceId} onDone={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  );
}

function CardForm({ card, defaultSourceId, onDone }: { card?: Card; defaultSourceId?: string; onDone: () => void }) {
  const sources = useMoneySources();
  const create = useCreateCard();
  const update = useUpdateCard();
  const saving = create.isPending || update.isPending;
  const form = useForm<CardFormValues>({
    resolver: zodResolver(cardFormSchema),
    defaultValues: {
      source_id: card?.source_id ?? defaultSourceId ?? "",
      card_name: card?.card_name ?? "",
      last_four_digits: card?.last_four_digits ?? "",
      expiry_month: card?.expiry_month ? String(card.expiry_month).padStart(2, "0") : "",
      expiry_year: card?.expiry_year ? String(card.expiry_year) : "",
      description: card?.description ?? "",
    },
  });
  const { control, formState, register } = form;
  const error = (name: (typeof FIELDS)[number]) => formState.errors[name]?.message;
  const sourceOptions = (sources.data ?? []).filter((source) => source.is_active || source.id === card?.source_id);

  function onSubmit(values: CardFormValues) {
    const details = {
      card_name: values.card_name,
      last_four_digits: orNull(values.last_four_digits),
      expiry_month: values.expiry_month ? Number(values.expiry_month) : null,
      expiry_year: values.expiry_year ? Number(values.expiry_year) : null,
      description: orNull(values.description),
    };
    const callbacks = {
      onSuccess: onDone,
      onError: (failure: unknown) => applyFieldErrors(failure, form.setError, FIELDS),
    };
    if (card) update.mutate({ id: card.id, data: details }, callbacks);
    else create.mutate({ ...details, source_id: values.source_id }, callbacks);
  }

  const expirySelect = (name: "expiry_month" | "expiry_year", options: string[], placeholder: string) => (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <Select value={field.value || NONE} onValueChange={(value) => field.onChange(value === NONE ? "" : value)}>
          <SelectTrigger id={`card-${name}`} className="w-full font-mono" aria-invalid={!!error(name)}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={NONE}>{placeholder}</SelectItem>
            {options.map((option) => (
              <SelectItem key={option} value={option}>
                {option}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    />
  );

  return (
    <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4">
      <FormField id="card-name" label="Card name" error={error("card_name")}>
        <Input id="card-name" maxLength={100} placeholder="e.g. Visa debit" aria-invalid={!!error("card_name")} {...register("card_name")} />
      </FormField>

      <FormField
        id="card-source"
        label="Money source"
        error={error("source_id")}
        description={card ? "A card can't be moved to another source." : undefined}
      >
        <Controller
          control={control}
          name="source_id"
          render={({ field }) => (
            <Select value={field.value} onValueChange={field.onChange} disabled={Boolean(card) || sources.isPending}>
              <SelectTrigger id="card-source" className="w-full" aria-invalid={!!error("source_id")}>
                <SelectValue placeholder={sources.isPending ? "Loading…" : "Select a source"} />
              </SelectTrigger>
              <SelectContent>
                {sourceOptions.map((source) => (
                  <SelectItem key={source.id} value={source.id}>
                    {source.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
      </FormField>

      <div className="grid grid-cols-3 gap-3">
        <FormField id="card-last-four" label="Last 4 digits" error={error("last_four_digits")}>
          <Input
            id="card-last-four"
            inputMode="numeric"
            maxLength={4}
            placeholder="1234"
            className="font-mono"
            aria-invalid={!!error("last_four_digits")}
            {...register("last_four_digits")}
          />
        </FormField>
        <FormField id="card-expiry_month" label="Exp. month" error={error("expiry_month")}>
          {expirySelect("expiry_month", MONTHS, "MM")}
        </FormField>
        <FormField id="card-expiry_year" label="Exp. year" error={error("expiry_year")}>
          {expirySelect("expiry_year", expiryYears(card?.expiry_year), "YYYY")}
        </FormField>
      </div>

      <FormField id="card-description" label="Purpose" error={error("description")}>
        <Input id="card-description" maxLength={500} placeholder="e.g. Online subscriptions" {...register("description")} />
      </FormField>

      <p className="flex items-start gap-2 rounded-md border bg-muted/50 p-2.5 text-[11px] text-muted-foreground">
        <ShieldCheckIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
        Only the last 4 digits are stored. Never enter the full card number, PIN or CVV.
      </p>

      <DialogFooter>
        <DialogClose asChild>
          <Button type="button" variant="outline" disabled={saving}>
            Cancel
          </Button>
        </DialogClose>
        <Button type="submit" disabled={saving}>
          {saving && <Spinner data-icon="inline-start" />}
          {card ? "Save changes" : "Link card"}
        </Button>
      </DialogFooter>
    </form>
  );
}
