"use client";

import type { QueryKey } from "@tanstack/react-query";

import { createCategory, updateCategory } from "@/actions/finance/categories";
import { createMoneySource, recalculateBalance, updateMoneySource } from "@/actions/finance/sources";
import {
  createTransaction,
  createTransfer,
  deleteTransaction,
  deleteTransfer,
  updateTransaction,
  updateTransfer,
} from "@/actions/finance/transactions";
import { type Patch, useActionMutation as useFinanceMutation } from "@/hooks/use-action-mutation";
import {
  financeKeys,
  type CategoryUpdate,
  type MoneySourceUpdate,
  type TransactionUpdate,
  type TransferUpdate,
} from "@/lib/finance";

// Any transaction write can move balances, totals and charts.
const TRANSACTION_DEPENDENTS: QueryKey[] = [
  financeKeys.transactions(),
  financeKeys.summary(),
  financeKeys.monthly(),
  financeKeys.byCategory(),
  financeKeys.sources(),
  financeKeys.statement(),
];

export const useCreateTransaction = () =>
  useFinanceMutation({
    action: createTransaction,
    invalidate: TRANSACTION_DEPENDENTS,
    success: (transaction) => `Recorded “${transaction.title}”`,
  });

export const useUpdateTransaction = () =>
  useFinanceMutation({
    action: ({ id, data }: Patch<TransactionUpdate>) => updateTransaction(id, data),
    invalidate: TRANSACTION_DEPENDENTS,
    success: "Transaction updated",
  });

export const useDeleteTransaction = () =>
  useFinanceMutation({
    action: deleteTransaction,
    invalidate: TRANSACTION_DEPENDENTS,
    success: "Transaction deleted",
  });

export const useCreateTransfer = () =>
  useFinanceMutation({
    action: createTransfer,
    invalidate: TRANSACTION_DEPENDENTS,
    success: "Transfer recorded",
  });

export const useUpdateTransfer = () =>
  useFinanceMutation({
    action: ({ id, data }: Patch<TransferUpdate>) => updateTransfer(id, data),
    invalidate: TRANSACTION_DEPENDENTS,
    success: "Transfer updated",
  });

export const useDeleteTransfer = () =>
  useFinanceMutation({
    action: deleteTransfer,
    invalidate: TRANSACTION_DEPENDENTS,
    success: "Transfer deleted",
  });

export const useRecalculateBalance = () =>
  useFinanceMutation({
    action: recalculateBalance,
    invalidate: [financeKeys.sources(), financeKeys.statement()],
    success: (source) => `${source.name}'s balance now matches its transactions`,
  });

export const useCreateMoneySource = () =>
  useFinanceMutation({
    action: createMoneySource,
    invalidate: [financeKeys.sources()],
    success: (source) => `Added “${source.name}”`,
  });

export const useUpdateMoneySource = () =>
  useFinanceMutation({
    action: ({ id, data }: Patch<MoneySourceUpdate>) => updateMoneySource(id, data),
    invalidate: [financeKeys.sources()],
    success: (source) => `Updated “${source.name}”`,
  });

export const useCreateCategory = () =>
  useFinanceMutation({
    action: createCategory,
    invalidate: [financeKeys.categories(), financeKeys.byCategory()],
    success: (category) => `Added “${category.name}”`,
  });

export const useUpdateCategory = () =>
  useFinanceMutation({
    action: ({ id, data }: Patch<CategoryUpdate>) => updateCategory(id, data),
    invalidate: [financeKeys.categories(), financeKeys.byCategory()],
    success: (category) => `Updated “${category.name}”`,
  });
