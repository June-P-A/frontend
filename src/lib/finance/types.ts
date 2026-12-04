// Mirrors the backend finance schemas. Money values are decimal strings (e.g. "1250.00").

export type SourceType = "bank" | "cash" | "ewallet";
export type CategoryType = "income" | "expense";
export type TransactionType = "income" | "expense" | "adjustment_in" | "adjustment_out";
export type TransactionStatus = "pending" | "completed" | "cancelled";

export type MoneySource = {
  id: string;
  name: string;
  source_type: SourceType;
  currency: string;
  opening_balance: string;
  current_balance: string;
  description: string | null;
  is_active: boolean;
  bank_name: string | null;
  branch: string | null;
  account_holder: string | null;
  /** "•••• 4821". The full number is only returned by the reveal endpoint. */
  account_number_masked: string | null;
  has_account_number: boolean;
  created_at: string;
  updated_at: string;
};

export type Category = {
  id: string;
  name: string;
  category_type: CategoryType;
  description: string | null;
  is_active: boolean;
  created_at: string;
};

export type Transaction = {
  id: string;
  source_id: string;
  category_id: string | null;
  title: string;
  description: string | null;
  amount: string;
  transaction_type: TransactionType;
  status: TransactionStatus;
  transaction_date: string;
  created_at: string;
  updated_at: string;
};

export type Page<T> = { items: T[]; total: number; limit: number; offset: number };

export type TransactionSummary = {
  inflow: string;
  outflow: string;
  net: string;
  inflow_count: number;
  outflow_count: number;
};

export type MonthlyCashflow = { month: string; inflow: string; outflow: string };

export type CategoryTotal = { category_id: string; name: string; total: string; count: number };

// ---- request bodies

type AccountDetails = {
  bank_name: string | null;
  branch: string | null;
  account_holder: string | null;
};

export type MoneySourceCreate = AccountDetails & {
  name: string;
  source_type: SourceType;
  opening_balance: string;
  description: string | null;
  is_active: boolean;
  /** Digits, spaces or dashes. Stored encrypted; never sent back. */
  account_number: string | null;
};
/** `account_number: null` removes the saved number; leaving it out keeps it. */
export type MoneySourceUpdate = Partial<
  Pick<MoneySource, "name" | "source_type" | "description" | "is_active"> & AccountDetails & { account_number: string | null }
>;

export type CategoryCreate = {
  name: string;
  category_type: CategoryType;
  description: string | null;
  is_active: boolean;
};
export type CategoryUpdate = Partial<Pick<Category, "name" | "description" | "is_active">>;

export type TransactionCreate = {
  source_id: string;
  category_id: string | null;
  title: string;
  description: string | null;
  amount: string;
  transaction_type: TransactionType;
  status: TransactionStatus;
  transaction_date: string;
};
export type TransactionUpdate = Partial<TransactionCreate>;

export type TransactionQuery = {
  q?: string;
  source_id?: string;
  category_id?: string;
  transaction_type?: TransactionType;
  status?: TransactionStatus;
  date_from?: string;
  date_to?: string;
};
export type TransactionFilters = TransactionQuery & { limit: number; offset: number };

export type CategoryBreakdownQuery = { category_type: CategoryType; date_from?: string; date_to?: string };
