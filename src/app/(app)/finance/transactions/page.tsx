import { Suspense } from "react";
import { connection } from "next/server";

import {
  getTransactionSummary,
  listCards,
  listCategories,
  listMoneySources,
  listTransactions,
} from "@/actions/finance";
import { PageLoader, TransactionsView } from "@/components";
import { ledgerFilters, ledgerQuery, parseLedgerParams, unwrap } from "@/lib/finance";

type SearchParams = PageProps<"/finance/transactions">["searchParams"];

export default function FinanceTransactionsPage({ searchParams }: PageProps<"/finance/transactions">) {
  // searchParams is only known per request, so it is read inside Suspense.
  return (
    <Suspense fallback={<PageLoader />}>
      <TransactionsContent searchParams={searchParams} />
    </Suspense>
  );
}

async function TransactionsContent({ searchParams }: { searchParams: SearchParams }) {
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
