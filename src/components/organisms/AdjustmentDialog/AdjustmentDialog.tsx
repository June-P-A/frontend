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
import { applyFieldErrors, useCreateTransaction } from "@/hooks/finance";
import { adjustmentFormSchema, formatMoney, type AdjustmentFormValues, type MoneySource } from "@/lib/finance";

const FIELDS = ["transaction_type", "amount", "description"] as const;
const DIRECTIONS = [
  { value: "adjustment_in", label: "Increase", hint: "Money you hadn't recorded" },
  { value: "adjustment_out", label: "Decrease", hint: "Fees, rounding or shortfall" },
] as const;

type AdjustmentDialogProps = {
  source: MoneySource | null;
  onOpenChange: (open: boolean) => void;
};

/** Corrects a source's balance by recording a completed adjustment transaction. */
export function AdjustmentDialog({ source, onOpenChange }: AdjustmentDialogProps) {
  return (
    <Dialog open={source !== null} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Adjust balance</DialogTitle>
          <DialogDescription>
            {source
              ? `${source.name} currently shows ${formatMoney(source.current_balance)}. The adjustment is recorded as a transaction.`
              : null}
          </DialogDescription>
        </DialogHeader>
        {source && <AdjustmentForm source={source} onDone={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  );
}

function AdjustmentForm({ source, onDone }: { source: MoneySource; onDone: () => void }) {
  const create = useCreateTransaction();
  const form = useForm<AdjustmentFormValues>({
    resolver: zodResolver(adjustmentFormSchema),
    defaultValues: { transaction_type: "adjustment_in", amount: "", description: "" },
  });
  const { control, formState, register } = form;
  const error = (name: (typeof FIELDS)[number]) => formState.errors[name]?.message;

  function onSubmit(values: AdjustmentFormValues) {
    create.mutate(
      {
        source_id: source.id,
        card_id: null,
        category_id: null,
        title: "Balance adjustment",
        description: values.description,
        amount: values.amount,
        transaction_type: values.transaction_type,
        status: "completed",
        transaction_date: new Date().toISOString(),
      },
      { onSuccess: onDone, onError: (failure) => applyFieldErrors(failure, form.setError, FIELDS) },
    );
  }

  return (
    <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4">
      <Controller
        control={control}
        name="transaction_type"
        render={({ field }) => (
          <RadioGroup value={field.value} onValueChange={field.onChange} className="grid grid-cols-2 gap-2" aria-label="Direction">
            {DIRECTIONS.map((direction) => (
              <Label
                key={direction.value}
                htmlFor={`adjust-${direction.value}`}
                className="flex cursor-pointer items-start gap-2 rounded-md border p-2.5 font-normal has-data-[state=checked]:border-foreground"
              >
                <RadioGroupItem id={`adjust-${direction.value}`} value={direction.value} className="mt-0.5" />
                <span>
                  <span className="block font-medium">{direction.label}</span>
                  <span className="text-[11px] text-muted-foreground">{direction.hint}</span>
                </span>
              </Label>
            ))}
          </RadioGroup>
        )}
      />
      <FormField id="adjust-amount" label="Amount" error={error("amount")}>
        <InputGroup>
          <InputGroupAddon>
            <InputGroupText className="font-mono text-xs">LKR</InputGroupText>
          </InputGroupAddon>
          <InputGroupInput
            id="adjust-amount"
            inputMode="decimal"
            placeholder="0.00"
            className="font-mono"
            aria-invalid={!!error("amount")}
            {...register("amount")}
          />
        </InputGroup>
      </FormField>
      <FormField id="adjust-reason" label="Reason" error={error("description")}>
        <Textarea
          id="adjust-reason"
          rows={3}
          maxLength={500}
          placeholder="e.g. Bank statement shows a service fee"
          aria-invalid={!!error("description")}
          {...register("description")}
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
          Record adjustment
        </Button>
      </DialogFooter>
    </form>
  );
}
