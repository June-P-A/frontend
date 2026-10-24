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
    card_id: z.string(),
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

export const moneySourceFormSchema = z.object({
  name: requiredText("Name", 100),
  source_type: z.enum(["bank", "ewallet", "cash"]),
  opening_balance: z.string().trim().regex(SIGNED_AMOUNT, "Enter an amount with up to 2 decimal places"),
  description: optionalText,
  is_active: z.boolean(),
});
export type MoneySourceFormValues = z.infer<typeof moneySourceFormSchema>;

export const adjustmentFormSchema = z.object({
  transaction_type: z.enum(["adjustment_in", "adjustment_out"]),
  amount: positiveAmount,
  description: requiredText("A reason", 500),
});
export type AdjustmentFormValues = z.infer<typeof adjustmentFormSchema>;

export const cardFormSchema = z
  .object({
    source_id: z.string().min(1, "Choose a money source"),
    card_name: requiredText("Card name", 100),
    last_four_digits: z.string().trim().regex(/^(\d{4})?$/, "Enter exactly 4 digits"),
    expiry_month: z.string(),
    expiry_year: z.string(),
    description: optionalText,
  })
  .refine((value) => Boolean(value.expiry_month) === Boolean(value.expiry_year), {
    path: ["expiry_year"],
    message: "Choose both month and year, or neither",
  });
export type CardFormValues = z.infer<typeof cardFormSchema>;

export const categoryFormSchema = z.object({
  name: requiredText("Name", 80),
  category_type: z.enum(["expense", "income"]),
  description: optionalText,
  is_active: z.boolean(),
});
export type CategoryFormValues = z.infer<typeof categoryFormSchema>;

/** Empty form strings become null for optional backend fields. */
export const orNull = (value: string) => (value.trim() ? value.trim() : null);
