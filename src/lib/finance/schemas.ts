import { z } from "zod";

// Form schemas mirror the backend rules so mistakes are caught before a request is sent.
// The backend stays authoritative: its errors are mapped back onto these fields.

const AMOUNT = /^\d{1,12}(\.\d{1,2})?$/;
const SIGNED_AMOUNT = /^-?\d{1,12}(\.\d{1,2})?$/;

const requiredText = (label: string, max: number) =>
  z.string().trim().min(1, `${label} is required`).max(max, `${label} must be at most ${max} characters`);
const optionalText = z.string().trim().max(500, "Must be at most 500 characters");
const positiveAmount = z
  .string()
  .trim()
  .regex(AMOUNT, "Enter an amount with up to 2 decimal places")
  .refine((value) => Number(value) > 0, "Amount must be greater than 0");

export const transactionFormSchema = z
  .object({
    transaction_type: z.enum(["income", "expense", "adjustment_in", "adjustment_out"]),
    title: requiredText("Title", 150),
    amount: positiveAmount,
    transaction_date: z.string().min(1, "Date is required"),
    source_id: z.string().min(1, "Choose a money source"),
    category_id: z.string(),
    status: z.enum(["pending", "completed", "cancelled"]),
    description: optionalText,
  })
  .superRefine((value, ctx) => {
    const isAdjustment = value.transaction_type.startsWith("adjustment");
    if (isAdjustment && !value.description) {
      ctx.addIssue({ code: "custom", path: ["description"], message: "Explain the reason for this adjustment" });
    }
    if (Number.isNaN(new Date(value.transaction_date).getTime())) {
      ctx.addIssue({ code: "custom", path: ["transaction_date"], message: "Enter a valid date" });
    }
  });
export type TransactionFormValues = z.infer<typeof transactionFormSchema>;

const accountText = z.string().trim().max(100, "Must be at most 100 characters");
const SEPARATORS = /[\s-]/g;

/** What the backend keeps of a typed account number: digits only. */
export const accountDigits = (value: string) => value.replace(SEPARATORS, "");

export const moneySourceFormSchema = z
  .object({
    name: requiredText("Name", 100),
    source_type: z.enum(["bank", "ewallet", "cash"]),
    opening_balance: z.string().trim().regex(SIGNED_AMOUNT, "Enter an amount with up to 2 decimal places"),
    description: optionalText,
    is_active: z.boolean(),
    bank_name: accountText,
    branch: accountText,
    account_holder: accountText,
    /** Empty when editing means "keep the saved number". */
    account_number: z.string().trim(),
    /** Editing only: forget the saved number. */
    remove_account_number: z.boolean(),
  })
  .superRefine((value, ctx) => {
    const digits = accountDigits(value.account_number);
    if (digits && !/^\d{6,20}$/.test(digits)) {
      ctx.addIssue({ code: "custom", path: ["account_number"], message: "An account number is 6 to 20 digits" });
    }
  });
export type MoneySourceFormValues = z.infer<typeof moneySourceFormSchema>;

export const adjustmentFormSchema = z.object({
  transaction_type: z.enum(["adjustment_in", "adjustment_out"]),
  amount: positiveAmount,
  description: requiredText("A reason", 500),
});
export type AdjustmentFormValues = z.infer<typeof adjustmentFormSchema>;

export const categoryFormSchema = z.object({
  name: requiredText("Name", 80),
  category_type: z.enum(["expense", "income"]),
  description: optionalText,
  is_active: z.boolean(),
});
export type CategoryFormValues = z.infer<typeof categoryFormSchema>;

export const transferFormSchema = z
  .object({
    from_source_id: z.string().min(1, "Choose where the money comes from"),
    to_source_id: z.string().min(1, "Choose where the money goes"),
    amount: positiveAmount,
    title: requiredText("Title", 150),
    transaction_date: z.string().min(1, "Date is required"),
    status: z.enum(["pending", "completed", "cancelled"]),
    description: optionalText,
  })
  .superRefine((value, ctx) => {
    if (value.from_source_id && value.from_source_id === value.to_source_id) {
      ctx.addIssue({ code: "custom", path: ["to_source_id"], message: "Choose a different source to move money into" });
    }
    if (Number.isNaN(new Date(value.transaction_date).getTime())) {
      ctx.addIssue({ code: "custom", path: ["transaction_date"], message: "Enter a valid date" });
    }
  });
export type TransferFormValues = z.infer<typeof transferFormSchema>;

/** Empty form strings become null for optional backend fields. */
export const orNull = (value: string) => (value.trim() ? value.trim() : null);
