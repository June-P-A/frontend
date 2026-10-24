"use client";

import { type QueryKey, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { createCard, updateCard } from "@/actions/finance/cards";
import { createCategory, updateCategory } from "@/actions/finance/categories";
import { createMoneySource, updateMoneySource } from "@/actions/finance/sources";
import { createTransaction, deleteTransaction, updateTransaction } from "@/actions/finance/transactions";
import {
  errorMessage,
  financeKeys,
  unwrap,
  type ActionResult,
  type CardUpdate,
  type CategoryUpdate,
  type MoneySourceUpdate,
  type TransactionUpdate,
} from "@/lib/finance";

// Any transaction write can move balances, totals and charts.
const TRANSACTION_DEPENDENTS: QueryKey[] = [
  financeKeys.transactions(),
  financeKeys.summary(),
  financeKeys.monthly(),
  financeKeys.byCategory(),
  financeKeys.sources(),
];

type MutationConfig<TData, TVars> = {
  action: (vars: TVars) => Promise<ActionResult<TData>>;
  invalidate: QueryKey[];
  success: string | ((data: TData, vars: TVars) => string);
};

/** Runs a server action, toasts the outcome and refreshes every query the write affects. */
function useFinanceMutation<TData, TVars>({ action, invalidate, success }: MutationConfig<TData, TVars>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (vars: TVars) => unwrap(await action(vars)),
    onSuccess: async (data, vars) => {
      toast.success(typeof success === "function" ? success(data, vars) : success);
      await Promise.all(invalidate.map((queryKey) => queryClient.invalidateQueries({ queryKey })));
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
}

type Patch<T> = { id: string; data: T };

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

export const useCreateCard = () =>
  useFinanceMutation({
    action: createCard,
    invalidate: [financeKeys.cards()],
    success: (card) => `Linked “${card.card_name}”`,
  });

export const useUpdateCard = () =>
  useFinanceMutation({
    action: ({ id, data }: Patch<CardUpdate>) => updateCard(id, data),
    invalidate: [financeKeys.cards()],
    success: (card) => `Updated “${card.card_name}”`,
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
