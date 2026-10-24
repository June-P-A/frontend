import { connection } from "next/server";

import {
  getTransactionSummary,
  listCards,
  listCategories,
  listMoneySources,
  listTransactions,
} from "@/actions/finance";
import { TransactionsView } from "@/components";
import { ledgerFilters, ledgerQuery, parseLedgerParams, unwrap } from "@/lib/finance";

export default async function FinanceTransactionsPage({ searchParams }: PageProps<"/finance/transactions">) {
  await connection(); // Period filters are relative to now.
  const params = parseLedgerParams(await searchParams);
  const [page, summary, sources, cards, categories] = await Promise.all([
    listTransactions(ledgerFilters(params)).then(unwrap),
    getTransactionSummary(ledgerQuery(params)).then(unwrap),
    listMoneySources().then(unwrap),
    listCards().then(unwrap),
    listCategories().then(unwrap),
  ]);

  return <TransactionsView initial={{ params, page, summary, sources, cards, categories }} />;
}
