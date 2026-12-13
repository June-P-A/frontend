import type { RecordableType, Transaction, TransactionType } from "./types";

// Dates are shown in one fixed zone so server-rendered and hydrated text always match.
export const DISPLAY_TIME_ZONE = "Asia/Colombo";
export const CURRENCY = "LKR";

const INFLOW_TYPES: ReadonlySet<TransactionType> = new Set(["income", "adjustment_in", "transfer_in"]);

export const isInflow = (type: TransactionType) => INFLOW_TYPES.has(type);

/** One side of a transfer between the user's own sources. */
export const isTransfer = (transaction: Pick<Transaction, "transfer_id">) => transaction.transfer_id !== null;

// ---- exact money arithmetic on decimal strings (integer cents)

const ZERO = BigInt(0);
const HUNDRED = BigInt(100);

export function toCents(value: string | number): bigint {
  const [whole, fraction = ""] = String(value).trim().split(".");
  const negative = whole.startsWith("-");
  const cents = BigInt(whole.replace("-", "") || "0") * HUNDRED + BigInt((fraction + "00").slice(0, 2));
  return negative ? -cents : cents;
}

export function fromCents(cents: bigint): string {
  const negative = cents < ZERO;
  const abs = negative ? -cents : cents;
  return `${negative ? "-" : ""}${abs / HUNDRED}.${(abs % HUNDRED).toString().padStart(2, "0")}`;
}

export const sumMoney = (values: (string | number)[]): string =>
  fromCents(values.reduce<bigint>((total, value) => total + toCents(value), ZERO));

/** -1, 0 or 1 depending on the sign of a money value. */
export const moneySign = (value: string | number): -1 | 0 | 1 => {
  const cents = toCents(value);
  return cents > ZERO ? 1 : cents < ZERO ? -1 : 0;
};

export const compareMoney = (a: string, b: string): -1 | 0 | 1 => {
  const difference = toCents(a) - toCents(b);
  return difference > ZERO ? 1 : difference < ZERO ? -1 : 0;
};

export const subtractMoney = (a: string, b: string) => fromCents(toCents(a) - toCents(b));

// ---- display

const amountFormat = new Intl.NumberFormat("en-LK", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const compactFormat = new Intl.NumberFormat("en-LK", { notation: "compact", maximumFractionDigits: 1 });

type MoneyFormatOptions = {
  /** "always" prefixes + or -, "negative" only shows -, "none" drops the sign. */
  sign?: "always" | "negative" | "none";
  currency?: string | false;
};

export function formatMoney(value: string | number, { sign = "negative", currency = CURRENCY }: MoneyFormatOptions = {}) {
  const cents = toCents(value);
  const negative = cents < ZERO;
  const abs = Number(negative ? -cents : cents) / 100;
  const prefix = sign === "none" ? "" : negative ? "- " : sign === "always" ? "+ " : "";
  return `${prefix}${currency ? `${currency} ` : ""}${amountFormat.format(abs)}`;
}

export const formatCompact = (value: string | number) => compactFormat.format(Number(value));

/** Amount of a transaction signed by its direction ("+ LKR 1.00" / "- LKR 1.00"). */
export const formatSignedAmount = (amount: string, type: TransactionType) =>
  formatMoney(isInflow(type) ? amount : `-${amount}`, { sign: "always" });

const dateFormat = new Intl.DateTimeFormat("en-CA", { timeZone: DISPLAY_TIME_ZONE, dateStyle: "medium" });
const timeFormat = new Intl.DateTimeFormat("en-GB", { timeZone: DISPLAY_TIME_ZONE, hour: "2-digit", minute: "2-digit" });
const monthFormat = new Intl.DateTimeFormat("en-GB", { month: "short", year: "2-digit", timeZone: "UTC" });

export const formatDate = (iso: string) => dateFormat.format(new Date(iso));
export const formatTime = (iso: string) => timeFormat.format(new Date(iso));

/** "2026-05" -> "May 26" */
export const formatMonth = (month: string) => monthFormat.format(new Date(`${month}-01T00:00:00Z`));


export const SOURCE_TYPE_LABELS = { bank: "Bank", ewallet: "E-Wallet", cash: "Cash" } as const;
export const TRANSACTION_TYPE_LABELS = {
  income: "Income",
  expense: "Expense",
  adjustment_in: "Adjustment (+)",
  adjustment_out: "Adjustment (-)",
  transfer_in: "Transfer in",
  transfer_out: "Transfer out",
} as const;
/** The types the record-transaction form offers; transfers have their own action. */
export const RECORDABLE_TYPES: readonly RecordableType[] = ["income", "expense", "adjustment_in", "adjustment_out"];
export const STATUS_LABELS = { completed: "Completed", pending: "Pending", cancelled: "Cancelled" } as const;
