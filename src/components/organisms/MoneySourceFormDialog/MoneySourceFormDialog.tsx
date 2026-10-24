"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";

import { FormField } from "@/components/molecules";
import {
  Button,
  Checkbox,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
  Label,
  RadioGroup,
  RadioGroupItem,
  Spinner,
  Textarea,
} from "@/components/ui";
import { applyFieldErrors, useCreateMoneySource, useUpdateMoneySource } from "@/hooks/finance";
import {
  moneySourceFormSchema,
  orNull,
  SOURCE_TYPE_LABELS,
  type MoneySource,
  type MoneySourceFormValues,
  type SourceType,
} from "@/lib/finance";

const FIELDS = ["name", "source_type", "opening_balance", "description", "is_active"] as const;
const SOURCE_TYPES = Object.keys(SOURCE_TYPE_LABELS) as SourceType[];

type MoneySourceFormDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Edit this source; omit to add a new one. */
  source?: MoneySource;
};

export function MoneySourceFormDialog({ open, onOpenChange, source }: MoneySourceFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{source ? "Edit money source" : "Add money source"}</DialogTitle>
          <DialogDescription>
            {source
              ? "The opening balance can't be changed. Use an adjustment to correct the balance."
              : "A bank account, e-wallet or cash you want to track."}
          </DialogDescription>
        </DialogHeader>
        {open && <MoneySourceForm source={source} onDone={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  );
}

function MoneySourceForm({ source, onDone }: { source?: MoneySource; onDone: () => void }) {
  const create = useCreateMoneySource();
  const update = useUpdateMoneySource();
  const saving = create.isPending || update.isPending;
  const form = useForm<MoneySourceFormValues>({
    resolver: zodResolver(moneySourceFormSchema),
    defaultValues: {
      name: source?.name ?? "",
      source_type: source?.source_type ?? "bank",
      opening_balance: source?.opening_balance ?? "0.00",
      description: source?.description ?? "",
      is_active: source?.is_active ?? true,
    },
  });
  const { control, formState, register } = form;
  const error = (name: (typeof FIELDS)[number]) => formState.errors[name]?.message;

  function onSubmit(values: MoneySourceFormValues) {
    const callbacks = {
      onSuccess: onDone,
      onError: (failure: unknown) => applyFieldErrors(failure, form.setError, FIELDS),
    };
    const details = {
      name: values.name,
      source_type: values.source_type,
      description: orNull(values.description),
      is_active: values.is_active,
    };
    if (source) update.mutate({ id: source.id, data: details }, callbacks);
    else create.mutate({ ...details, opening_balance: values.opening_balance }, callbacks);
  }

  return (
    <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4">
      <FormField id="source-name" label="Name" error={error("name")}>
        <Input
          id="source-name"
          maxLength={100}
          placeholder="e.g. Commercial Bank savings"
          aria-invalid={!!error("name")}
          {...register("name")}
        />
      </FormField>

      <FormField id="source-type" label="Type" error={error("source_type")}>
        <Controller
          control={control}
          name="source_type"
          render={({ field }) => (
            <RadioGroup id="source-type" value={field.value} onValueChange={field.onChange} className="grid grid-cols-3 gap-2">
              {SOURCE_TYPES.map((type) => (
                <Label
                  key={type}
                  htmlFor={`source-type-${type}`}
                  className="flex cursor-pointer items-center justify-center gap-2 rounded-md border p-2.5 has-data-[state=checked]:border-foreground"
                >
                  <RadioGroupItem id={`source-type-${type}`} value={type} />
                  {SOURCE_TYPE_LABELS[type]}
                </Label>
              ))}
            </RadioGroup>
          )}
        />
      </FormField>

      {!source && (
        <FormField id="source-opening" label="Opening balance" error={error("opening_balance")}>
          <InputGroup>
            <InputGroupAddon>
              <InputGroupText className="font-mono text-xs">LKR</InputGroupText>
            </InputGroupAddon>
            <InputGroupInput
              id="source-opening"
              inputMode="decimal"
              className="font-mono"
              aria-invalid={!!error("opening_balance")}
              {...register("opening_balance")}
            />
          </InputGroup>
        </FormField>
      )}

      <FormField id="source-description" label="Description" error={error("description")}>
        <Textarea id="source-description" rows={2} maxLength={500} placeholder="Optional notes" {...register("description")} />
      </FormField>

      <Controller
        control={control}
        name="is_active"
        render={({ field }) => (
          <Label className="flex items-center gap-2 rounded-md border bg-muted/50 p-2.5 font-normal">
            <Checkbox checked={field.value} onCheckedChange={(checked) => field.onChange(checked === true)} />
            Active — available for new transactions
          </Label>
        )}
      />

      <DialogFooter>
        <DialogClose asChild>
          <Button type="button" variant="outline" disabled={saving}>
            Cancel
          </Button>
        </DialogClose>
        <Button type="submit" disabled={saving}>
          {saving && <Spinner data-icon="inline-start" />}
          {source ? "Save changes" : "Add source"}
        </Button>
      </DialogFooter>
    </form>
  );
}
