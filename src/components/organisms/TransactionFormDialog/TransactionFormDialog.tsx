"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm, useWatch } from "react-hook-form";

import { ErrorState, FormField } from "@/components/molecules";
import { LottieLoader } from "@/components/atoms";
import {
  Button,
  ButtonGroup,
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
import {
  applyFieldErrors,
  useCards,
  useCategories,
  useCreateTransaction,
  useMoneySources,
  useUpdateTransaction,
} from "@/hooks/finance";
import {
  errorMessage,
  orNull,
  STATUS_LABELS,
  transactionFormSchema,
  TRANSACTION_TYPE_LABELS,
  type Transaction,
  type TransactionCreate,
  type TransactionFormValues,
  type TransactionType,
  type TransactionUpdate,
} from "@/lib/finance";

const NONE = "none";
const FIELDS = [
  "transaction_type",
  "title",
  "amount",
  "transaction_date",
  "source_id",
  "card_id",
  "category_id",
  "status",
  "description",
] as const;
const TYPES = Object.keys(TRANSACTION_TYPE_LABELS) as TransactionType[];

/** Value for a `datetime-local` input in the browser's time zone. */
function toLocalInput(date: Date) {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

function initialValues(transaction?: Transaction, sourceId?: string): TransactionFormValues {
  if (transaction) {
    return {
      transaction_type: transaction.transaction_type,
      title: transaction.title,
      amount: transaction.amount,
      transaction_date: toLocalInput(new Date(transaction.transaction_date)),
      source_id: transaction.source_id,
      card_id: transaction.card_id ?? NONE,
      category_id: transaction.category_id ?? NONE,
      status: transaction.status,
      description: transaction.description ?? "",
    };
  }
  return {
    transaction_type: "expense",
    title: "",
    amount: "",
    transaction_date: toLocalInput(new Date()),
    source_id: sourceId ?? "",
    card_id: NONE,
    category_id: NONE,
    status: "completed",
    description: "",
  };
}

type TransactionFormDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Edit this transaction; omit to record a new one. */
  transaction?: Transaction;
  defaultSourceId?: string;
};

export function TransactionFormDialog({ open, onOpenChange, transaction, defaultSourceId }: TransactionFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{transaction ? "Edit transaction" : "Record transaction"}</DialogTitle>
          <DialogDescription>
            Completed transactions update the money source balance immediately.
          </DialogDescription>
        </DialogHeader>
        {open && (
          <TransactionForm
            transaction={transaction}
            defaultSourceId={defaultSourceId}
            onDone={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function TransactionForm({ transaction, defaultSourceId, onDone }: {
  transaction?: Transaction;
  defaultSourceId?: string;
  onDone: () => void;
}) {
  const sources = useMoneySources();
  const cards = useCards();
  const categories = useCategories();
  const create = useCreateTransaction();
  const update = useUpdateTransaction();
  const saving = create.isPending || update.isPending;

  const form = useForm<TransactionFormValues>({
    resolver: zodResolver(transactionFormSchema),
    defaultValues: initialValues(transaction, defaultSourceId),
  });
  const { control, formState, register, setValue } = form;
  // Read during render so react-hook-form tracks which fields the user changed.
  const { dirtyFields } = formState;
  const [type, sourceId, title] = useWatch({ control, name: ["transaction_type", "source_id", "title"] });
  const isAdjustment = type.startsWith("adjustment");

  if (sources.isPending || cards.isPending || categories.isPending) {
    return <LottieLoader label="Loading accounts" size="sm" className="py-8" />;
  }
  if (sources.isError || cards.isError || categories.isError) {
    const retry = () => Promise.all([sources.refetch(), cards.refetch(), categories.refetch()]);
    return (
      <ErrorState
        message={errorMessage(sources.error ?? cards.error ?? categories.error)}
        onRetry={() => void retry()}
      />
    );
  }

  // Inactive items stay selectable only when this transaction already uses them.
  const sourceOptions = sources.data.filter((s) => s.is_active || s.id === transaction?.source_id);
  const cardOptions = cards.data.filter(
    (c) => c.source_id === sourceId && (c.is_active || c.id === transaction?.card_id),
  );
  const categoryOptions = categories.data.filter(
    (c) => c.category_type === type && (c.is_active || c.id === transaction?.category_id),
  );
  const statuses = transaction ? (["completed", "pending", "cancelled"] as const) : (["completed", "pending"] as const);

  function onSubmit(values: TransactionFormValues) {
    const payload: TransactionCreate = {
      source_id: values.source_id,
      card_id: values.card_id === NONE ? null : values.card_id,
      category_id: values.category_id === NONE ? null : values.category_id,
      title: values.title,
      description: orNull(values.description),
      amount: values.amount,
      transaction_type: values.transaction_type,
      status: values.status,
      transaction_date: new Date(values.transaction_date).toISOString(),
    };
    const callbacks = {
      onSuccess: onDone,
      onError: (error: unknown) => applyFieldErrors(error, form.setError, FIELDS),
    };
    if (!transaction) {
      create.mutate(payload, callbacks);
      return;
    }
    // Send only what changed, so untouched values (e.g. the date's seconds) are kept as stored.
    const changes: TransactionUpdate = Object.fromEntries(
      Object.entries(payload).filter(([field]) => dirtyFields[field as keyof TransactionFormValues]),
    );
    if (Object.keys(changes).length === 0) onDone();
    else update.mutate({ id: transaction.id, data: changes }, callbacks);
  }

  const error = (name: (typeof FIELDS)[number]) => formState.errors[name]?.message;

  return (
    <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4">
      <Controller
        control={control}
        name="transaction_type"
        render={({ field }) => (
          <ButtonGroup aria-label="Transaction type" className="w-full">
            {TYPES.map((value) => (
              <Button
                key={value}
                type="button"
                size="sm"
                className="flex-1"
                variant={field.value === value ? "default" : "outline"}
                aria-pressed={field.value === value}
                onClick={() => {
                  field.onChange(value);
                  setValue("category_id", NONE, { shouldDirty: true });
                }}
              >
                {TRANSACTION_TYPE_LABELS[value]}
              </Button>
            ))}
          </ButtonGroup>
        )}
      />

      <FormField
        id="tx-title"
        label="Title"
        error={error("title")}
        aside={<span className="font-mono text-[10px] text-muted-foreground">{title.length} / 150</span>}
      >
        <Input id="tx-title" maxLength={150} placeholder="e.g. Electricity bill" aria-invalid={!!error("title")} {...register("title")} />
      </FormField>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <FormField id="tx-amount" label="Amount" error={error("amount")}>
          <InputGroup>
            <InputGroupAddon>
              <InputGroupText className="font-mono text-xs">LKR</InputGroupText>
            </InputGroupAddon>
            <InputGroupInput
              id="tx-amount"
              inputMode="decimal"
              placeholder="0.00"
              className="font-mono"
              aria-invalid={!!error("amount")}
              {...register("amount")}
            />
          </InputGroup>
        </FormField>
        <FormField id="tx-date" label="Date & time" error={error("transaction_date")}>
          <Input id="tx-date" type="datetime-local" aria-invalid={!!error("transaction_date")} {...register("transaction_date")} />
        </FormField>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <FormField id="tx-source" label="Money source" error={error("source_id")}>
          <Controller
            control={control}
            name="source_id"
            render={({ field }) => (
              <Select
                value={field.value}
                onValueChange={(value) => {
                  field.onChange(value);
                  setValue("card_id", NONE, { shouldDirty: true });
                }}
              >
                <SelectTrigger id="tx-source" className="w-full" aria-invalid={!!error("source_id")}>
                  <SelectValue placeholder="Select a source" />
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
        <FormField id="tx-card" label="Card" error={error("card_id")}>
          <Controller
            control={control}
            name="card_id"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange} disabled={!sourceId}>
                <SelectTrigger id="tx-card" className="w-full" aria-invalid={!!error("card_id")}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>No card</SelectItem>
                  {cardOptions.map((card) => (
                    <SelectItem key={card.id} value={card.id}>
                      {card.card_name}
                      {card.last_four_digits ? ` •••• ${card.last_four_digits}` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </FormField>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <FormField
          id="tx-category"
          label="Category"
          error={error("category_id")}
          description={isAdjustment ? "Adjustments don't use categories." : undefined}
        >
          <Controller
            control={control}
            name="category_id"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange} disabled={isAdjustment}>
                <SelectTrigger id="tx-category" className="w-full" aria-invalid={!!error("category_id")}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>No category</SelectItem>
                  {categoryOptions.map((category) => (
                    <SelectItem key={category.id} value={category.id}>
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </FormField>
        <FormField id="tx-status" label="Status" error={error("status")}>
          <Controller
            control={control}
            name="status"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="tx-status" className="w-full">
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

      <FormField
        id="tx-description"
        label={isAdjustment ? "Reason (required)" : "Description"}
        error={error("description")}
      >
        <Textarea
          id="tx-description"
          rows={2}
          maxLength={500}
          placeholder={isAdjustment ? "Why is this adjustment needed?" : "Optional notes"}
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
        <Button type="submit" disabled={saving}>
          {saving && <Spinner data-icon="inline-start" />}
          {transaction ? "Save changes" : "Record transaction"}
        </Button>
      </DialogFooter>
    </form>
  );
}
