"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeftRightIcon, ArrowRightIcon } from "lucide-react";
import { Controller, useForm, useWatch } from "react-hook-form";

import { LottieLoader } from "@/components/atoms";
import { ErrorState, FormField } from "@/components/molecules";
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
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  InputGroupText,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Spinner,
  Textarea,
} from "@/components/ui";
import { applyFieldErrors, useCreateTransfer, useMoneySources, useTransfer, useUpdateTransfer } from "@/hooks/finance";
import { cn } from "@/lib/utils";
import {
  errorMessage,
  formatMoney,
  fromCents,
  moneySign,
  orNull,
  STATUS_LABELS,
  toCents,
  transferFormSchema,
  type MoneySource,
  type Transfer,
  type TransferCreate,
  type TransferFormValues,
  type TransferUpdate,
} from "@/lib/finance";

const FIELDS = [
  "from_source_id",
  "to_source_id",
  "amount",
  "title",
  "transaction_date",
  "status",
  "description",
] as const;
const AMOUNT = /^\d{1,12}(\.\d{1,2})?$/;

/** Value for a `datetime-local` input in the browser's time zone. */
function toLocalInput(date: Date) {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

type TransferDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Edit this transfer; leave it out to make a new one. */
  transferId?: string | null;
  /** For a new transfer: the source the money leaves. */
  defaultFromId?: string;
};

/** Moves money between two of the user's own sources. Both sides are recorded and changed together. */
export function TransferDialog({ open, onOpenChange, transferId = null, defaultFromId }: TransferDialogProps) {
  const editing = transferId !== null;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{editing ? "Edit transfer" : "Transfer money"}</DialogTitle>
          <DialogDescription>
            Move money between your own sources. It shows on both, and isn&apos;t counted as income or spending.
          </DialogDescription>
        </DialogHeader>
        {open && (
          <TransferLoader transferId={transferId} defaultFromId={defaultFromId} onDone={() => onOpenChange(false)} />
        )}
      </DialogContent>
    </Dialog>
  );
}

function TransferLoader({ transferId, defaultFromId, onDone }: {
  transferId: string | null;
  defaultFromId?: string;
  onDone: () => void;
}) {
  const sources = useMoneySources();
  const transfer = useTransfer(transferId);

  if (sources.isPending || (transferId !== null && transfer.isPending)) {
    return <LottieLoader label="Loading accounts" size="sm" className="py-8" />;
  }
  if (sources.isError || transfer.isError) {
    return (
      <ErrorState
        message={errorMessage(sources.error ?? transfer.error)}
        onRetry={() => void Promise.all([sources.refetch(), transferId ? transfer.refetch() : null])}
      />
    );
  }
  return (
    <TransferForm
      sources={sources.data}
      transfer={transferId ? transfer.data : undefined}
      defaultFromId={defaultFromId}
      onDone={onDone}
    />
  );
}

function initialValues(sources: MoneySource[], transfer?: Transfer, defaultFromId?: string): TransferFormValues {
  if (transfer) {
    return {
      from_source_id: transfer.from_source_id,
      to_source_id: transfer.to_source_id,
      amount: transfer.amount,
      title: transfer.title,
      transaction_date: toLocalInput(new Date(transfer.transaction_date)),
      status: transfer.status,
      description: transfer.description ?? "",
    };
  }
  const active = sources.filter((source) => source.is_active);
  const from = defaultFromId ?? active[0]?.id ?? "";
  return {
    from_source_id: from,
    to_source_id: active.find((source) => source.id !== from)?.id ?? "",
    amount: "",
    title: "Transfer",
    transaction_date: toLocalInput(new Date()),
    status: "completed",
    description: "",
  };
}

/** What each source's balance becomes: the stored transfer's effect undone, the new one applied. */
function previewBalances(sources: MoneySource[], values: Partial<TransferFormValues>, transfer?: Transfer) {
  const balances = new Map(sources.map((source) => [source.id, toCents(source.current_balance)]));
  const move = (id: string | undefined, cents: bigint) => {
    if (id && balances.has(id)) balances.set(id, balances.get(id)! + cents);
  };
  if (transfer?.status === "completed") {
    move(transfer.from_source_id, toCents(transfer.amount));
    move(transfer.to_source_id, -toCents(transfer.amount));
  }
  const amount = AMOUNT.test(values.amount ?? "") ? toCents(values.amount!) : BigInt(0);
  if (values.status === "completed") {
    move(values.from_source_id, -amount);
    move(values.to_source_id, amount);
  }
  return (id: string | undefined) => (id && balances.has(id) ? fromCents(balances.get(id)!) : undefined);
}

function TransferForm({ sources, transfer, defaultFromId, onDone }: {
  sources: MoneySource[];
  transfer?: Transfer;
  defaultFromId?: string;
  onDone: () => void;
}) {
  const create = useCreateTransfer();
  const update = useUpdateTransfer();
  const saving = create.isPending || update.isPending;
  const form = useForm<TransferFormValues>({
    resolver: zodResolver(transferFormSchema),
    defaultValues: initialValues(sources, transfer, defaultFromId),
  });
  const { control, formState, register, setValue, getValues } = form;
  const { dirtyFields } = formState;
  const watched = useWatch({ control });

  // Inactive sources stay selectable only where this transfer already uses them.
  const options = sources.filter(
    (source) => source.is_active || source.id === transfer?.from_source_id || source.id === transfer?.to_source_id,
  );
  const byId = new Map(sources.map((source) => [source.id, source]));
  const from = byId.get(watched.from_source_id ?? "");
  const to = byId.get(watched.to_source_id ?? "");
  const currency = from?.currency ?? "LKR";
  const mismatch = from && to && from.currency !== to.currency;
  const after = previewBalances(sources, watched, transfer);
  const error = (name: (typeof FIELDS)[number]) => formState.errors[name]?.message;
  const statuses = transfer ? (["completed", "pending", "cancelled"] as const) : (["completed", "pending"] as const);

  function swap() {
    const { from_source_id, to_source_id } = getValues();
    setValue("from_source_id", to_source_id, { shouldDirty: true, shouldValidate: formState.isSubmitted });
    setValue("to_source_id", from_source_id, { shouldDirty: true, shouldValidate: formState.isSubmitted });
  }

  function onSubmit(values: TransferFormValues) {
    if (mismatch) return;
    const payload: TransferCreate = {
      from_source_id: values.from_source_id,
      to_source_id: values.to_source_id,
      amount: values.amount,
      title: values.title,
      description: orNull(values.description),
      status: values.status,
      transaction_date: new Date(values.transaction_date).toISOString(),
    };
    const callbacks = {
      onSuccess: onDone,
      onError: (failure: unknown) => applyFieldErrors(failure, form.setError, FIELDS),
    };
    if (!transfer) {
      create.mutate(payload, callbacks);
      return;
    }
    // Send only what changed, so untouched values (e.g. the date's seconds) are kept as stored.
    const changes: TransferUpdate = Object.fromEntries(
      Object.entries(payload).filter(([field]) => dirtyFields[field as keyof TransferFormValues]),
    );
    if (Object.keys(changes).length === 0) onDone();
    else update.mutate({ id: transfer.transfer_id, data: changes }, callbacks);
  }

  return (
    <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-5">
      <div className="grid grid-cols-1 items-stretch gap-2 sm:grid-cols-[1fr_auto_1fr]">
        <SourceSide
          id="transfer-from"
          label="From"
          name="from_source_id"
          control={control}
          options={options}
          error={error("from_source_id")}
          source={from}
          after={after(from?.id)}
        />
        <div className="flex items-center justify-center">
          <Button
            type="button"
            variant="outline"
            size="icon"
            className="size-11 rounded-full sm:size-9"
            aria-label="Swap the two sources"
            onClick={swap}
          >
            <ArrowLeftRightIcon className="rotate-90 sm:rotate-0" />
          </Button>
        </div>
        <SourceSide
          id="transfer-to"
          label="To"
          name="to_source_id"
          control={control}
          options={options}
          error={error("to_source_id") ?? (mismatch ? `${to!.name} holds ${to!.currency}, not ${currency}` : undefined)}
          source={to}
          after={after(to?.id)}
        />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <FormField id="transfer-amount" label="Amount" error={error("amount")}>
          <InputGroup>
            <InputGroupAddon>
              <InputGroupText className="font-mono text-xs">{currency}</InputGroupText>
            </InputGroupAddon>
            <InputGroupInput
              id="transfer-amount"
              inputMode="decimal"
              placeholder="0.00"
              className="font-mono"
              aria-invalid={!!error("amount")}
              {...register("amount")}
            />
          </InputGroup>
        </FormField>
        <FormField id="transfer-date" label="Date & time" error={error("transaction_date")}>
          <Input
            id="transfer-date"
            type="datetime-local"
            aria-invalid={!!error("transaction_date")}
            {...register("transaction_date")}
          />
        </FormField>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <FormField id="transfer-title" label="Title" error={error("title")}>
          <Input id="transfer-title" maxLength={150} aria-invalid={!!error("title")} {...register("title")} />
        </FormField>
        <FormField
          id="transfer-status"
          label="Status"
          error={error("status")}
          description={watched.status === "pending" ? "Balances move once it is completed." : undefined}
        >
          <Controller
            control={control}
            name="status"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="transfer-status" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {statuses.map((status) => (
                    <SelectItem key={status} value={status}>
                      {STATUS_LABELS[status]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </FormField>
      </div>

      <FormField id="transfer-description" label="Note" error={error("description")}>
        <Textarea
          id="transfer-description"
          rows={2}
          maxLength={500}
          placeholder="e.g. ATM withdrawal at Kandy"
          aria-invalid={!!error("description")}
          {...register("description")}
        />
      </FormField>

      <DialogFooter>
        <DialogClose asChild>
          <Button type="button" variant="outline" disabled={saving}>
            Cancel
          </Button>
        </DialogClose>
        <Button type="submit" disabled={saving || Boolean(mismatch)}>
          {saving && <Spinner data-icon="inline-start" />}
          {transfer ? "Save transfer" : "Transfer money"}
        </Button>
      </DialogFooter>
    </form>
  );
}

function SourceSide({ id, label, name, control, options, error, source, after }: {
  id: string;
  label: string;
  name: "from_source_id" | "to_source_id";
  control: ReturnType<typeof useForm<TransferFormValues>>["control"];
  options: MoneySource[];
  error?: string;
  source?: MoneySource;
  after?: string;
}) {
  const changes = source && after !== undefined && after !== fromCents(toCents(source.current_balance));
  return (
    <div className={cn("flex flex-col gap-2 rounded-lg border bg-muted/40 p-3", error && "border-destructive/60")}>
      <FormField id={id} label={label} error={error}>
        <Controller
          control={control}
          name={name}
          render={({ field }) => (
            <Select value={field.value} onValueChange={field.onChange}>
              <SelectTrigger id={id} className="w-full bg-background" aria-invalid={!!error}>
                <SelectValue placeholder="Choose a source" />
              </SelectTrigger>
              <SelectContent>
                {options.map((option) => (
                  <SelectItem key={option.id} value={option.id}>
                    {option.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
      </FormField>
      {source && (
        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 font-mono text-[11px] tabular-nums" aria-live="polite">
          <span className="text-muted-foreground">{formatMoney(source.current_balance, { currency: source.currency })}</span>
          {changes && (
            <>
              <ArrowRightIcon className="size-3 text-muted-foreground" aria-label="becomes" />
              <span className={cn("font-medium", moneySign(after) < 0 && "text-rose-600 dark:text-rose-400")}>
                {formatMoney(after, { currency: source.currency })}
              </span>
            </>
          )}
        </div>
      )}
    </div>
  );
}
