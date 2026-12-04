"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { LockIcon } from "lucide-react";
import { Controller, useForm, useWatch } from "react-hook-form";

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
  accountDigits,
  moneySourceFormSchema,
  orNull,
  SOURCE_TYPE_LABELS,
  type MoneySource,
  type MoneySourceFormValues,
  type MoneySourceUpdate,
  type SourceType,
} from "@/lib/finance";

const FIELDS = [
  "name",
  "source_type",
  "opening_balance",
  "description",
  "is_active",
  "bank_name",
  "branch",
  "account_holder",
  "account_number",
] as const;
const SOURCE_TYPES = Object.keys(SOURCE_TYPE_LABELS) as SourceType[];

type MoneySourceFormDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Edit this source; omit to add a new one. */
  source?: MoneySource;
};

export function MoneySourceFormDialog({ open, onOpenChange, source }: Readonly<MoneySourceFormDialogProps>) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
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

/** Only what changed: the backend rejects unexpected nulls. */
function changes(source: MoneySource, values: MoneySourceFormValues, hasAccount: boolean): MoneySourceUpdate {
  const patch: MoneySourceUpdate = {};
  if (values.name !== source.name) patch.name = values.name;
  if (values.source_type !== source.source_type) patch.source_type = values.source_type;
  if (orNull(values.description) !== source.description) patch.description = orNull(values.description);
  if (values.is_active !== source.is_active) patch.is_active = values.is_active;
  for (const field of ["bank_name", "branch", "account_holder"] as const) {
    const next = hasAccount ? orNull(values[field]) : null;
    if (next !== source[field]) patch[field] = next;
  }
  if (!hasAccount || values.remove_account_number) {
    if (source.has_account_number) patch.account_number = null;
  } else if (values.account_number) {
    patch.account_number = accountDigits(values.account_number);
  }
  return patch;
}

function MoneySourceForm({ source, onDone }: Readonly<{ source?: MoneySource; onDone: () => void }>) {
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
      bank_name: source?.bank_name ?? "",
      branch: source?.branch ?? "",
      account_holder: source?.account_holder ?? "",
      account_number: "",
      remove_account_number: false,
    },
  });
  const { control, formState, register } = form;
  const sourceType = useWatch({ control, name: "source_type" });
  const removeNumber = useWatch({ control, name: "remove_account_number" });
  // Cash has no bank or account number.
  const hasAccount = sourceType !== "cash";
  const error = (name: (typeof FIELDS)[number]) => formState.errors[name]?.message;

  function onSubmit(values: MoneySourceFormValues) {
    const callbacks = {
      onSuccess: onDone,
      onError: (failure: unknown) => applyFieldErrors(failure, form.setError, FIELDS),
    };
    if (source) {
      const patch = changes(source, values, hasAccount);
      if (Object.keys(patch).length === 0) return onDone();
      update.mutate({ id: source.id, data: patch }, callbacks);
      return;
    }
    create.mutate(
      {
        name: values.name,
        source_type: values.source_type,
        description: orNull(values.description),
        is_active: values.is_active,
        opening_balance: values.opening_balance,
        bank_name: hasAccount ? orNull(values.bank_name) : null,
        branch: hasAccount ? orNull(values.branch) : null,
        account_holder: hasAccount ? orNull(values.account_holder) : null,
        account_number: hasAccount && values.account_number ? accountDigits(values.account_number) : null,
      },
      callbacks,
    );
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

      {hasAccount && (
        <fieldset className="flex flex-col gap-3 rounded-md border p-3">
          <legend className="px-1 text-xs font-medium text-muted-foreground">
            {sourceType === "bank" ? "Bank account" : "Wallet account"} (optional)
          </legend>
          <div className="grid grid-cols-2 gap-3">
            <FormField id="source-bank" label={sourceType === "bank" ? "Bank" : "Provider"} error={error("bank_name")}>
              <Input
                id="source-bank"
                maxLength={100}
                placeholder={sourceType === "bank" ? "e.g. Commercial Bank" : "e.g. eZ Cash"}
                {...register("bank_name")}
              />
            </FormField>
            <FormField id="source-branch" label="Branch" error={error("branch")}>
              <Input id="source-branch" maxLength={100} placeholder="e.g. Kandy" {...register("branch")} />
            </FormField>
          </div>
          <FormField id="source-holder" label="Account holder" error={error("account_holder")}>
            <Input id="source-holder" maxLength={100} autoComplete="off" {...register("account_holder")} />
          </FormField>
          <FormField
            id="source-account-number"
            label={source?.has_account_number ? "New account number" : "Account number"}
            error={error("account_number")}
            description={
              source?.has_account_number
                ? `Saved: ${source.account_number_masked}. Leave empty to keep it.`
                : "Stored encrypted. June's AI only ever sees the last 4 digits."
            }
          >
            <InputGroup>
              <InputGroupAddon>
                <LockIcon />
              </InputGroupAddon>
              <InputGroupInput
                id="source-account-number"
                inputMode="numeric"
                autoComplete="off"
                className="font-mono"
                disabled={removeNumber}
                aria-invalid={!!error("account_number")}
                {...register("account_number")}
              />
            </InputGroup>
            {source?.has_account_number && (
              <Controller
                control={control}
                name="remove_account_number"
                render={({ field }) => (
                  <Label className="flex items-center gap-2 text-xs font-normal text-muted-foreground">
                    <Checkbox checked={field.value} onCheckedChange={(checked) => field.onChange(checked === true)} />
                    Remove the saved number
                  </Label>
                )}
              />
            )}
          </FormField>
        </fieldset>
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
