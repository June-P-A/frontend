// Mirrors the backend finance schemas. Money values are decimal strings (e.g. "1250.00").

export type SourceType = "bank" | "cash" | "ewallet";
export type CategoryType = "income" | "expense";
/** What a user records directly. Transfers are made as a pair with the transfer action. */
export type RecordableType = "income" | "expense" | "adjustment_in" | "adjustment_out";
export type TransferType = "transfer_in" | "transfer_out";
export type TransactionType = RecordableType | TransferType;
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
  /** Both legs of a transfer share this id. */
  transfer_id: string | null;
  /** On a transfer leg, the source on the other side. */
  counterpart_source_id: string | null;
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

/** A transaction with the source's balance just before and after it (equal for pending and cancelled). */
export type StatementEntry = Transaction & { balance_before: string; balance_after: string };

/** One money source's balance just before and just after a transaction. */
export type BalanceSide = {
  source_id: string;
  source_name: string;
  currency: string;
  balance_before: string;
  balance_after: string;
};

/** What a transaction did to its source's balance; a transfer has both sides, the one money left first. */
export type TransactionBalances = {
  transaction_id: string;
  /** Only completed transactions move a balance. */
  counts: boolean;
  sides: BalanceSide[];
};

/** A money source's ledger with running balances, worked out by the backend when asked. */
export type SourceStatement = {
  source_id: string;
  name: string;
  currency: string;
  /** Balance at the start of the period. */
  opening_balance: string;
  /** Balance at the end of the period. */
  closing_balance: string;
  current_balance: string;
  ledger_balance: string;
  /** False when the kept balance drifted from the ledger; recalculating repairs it. */
  balance_matches: boolean;
  page: Page<StatementEntry>;
};

export type StatementQuery = { date_from?: string; date_to?: string; limit: number; offset: number };

export type Transfer = {
  transfer_id: string;
  from_source_id: string;
  to_source_id: string;
  amount: string;
  title: string;
  description: string | null;
  status: TransactionStatus;
  transaction_date: string;
  /** The leg out of `from_source_id`, then the leg into `to_source_id`. */
  legs: [Transaction, Transaction];
};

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
  transaction_type: RecordableType;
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

export type TransferCreate = {
  from_source_id: string;
  to_source_id: string;
  amount: string;
  title: string;
  description: string | null;
  status: TransactionStatus;
  transaction_date: string;
};
export type TransferUpdate = Partial<TransferCreate>;
