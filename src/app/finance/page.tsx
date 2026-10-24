import { Suspense } from "react";
import { connection } from "next/server";

import {
  getCategoryTotals,
  getMonthlyCashflow,
  getTransactionSummary,
  listCards,
  listCategories,
  listMoneySources,
  listTransactions,
} from "@/actions/finance";
import { DashboardView, PageLoader } from "@/components";
import { DASHBOARD_MONTHS, monthStart, RECENT_LIMIT, unwrap } from "@/lib/finance";

export default function FinanceDashboardPage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <DashboardContent />
    </Suspense>
  );
}

async function DashboardContent() {
  await connection(); // Per-request data: balances and "this month" depend on now.
  const since = monthStart();
  const [sources, cards, categories, summary, monthly, expenses, recent] = await Promise.all([
    listMoneySources().then(unwrap),
    listCards().then(unwrap),
    listCategories().then(unwrap),
    getTransactionSummary({ date_from: since }).then(unwrap),
    getMonthlyCashflow(DASHBOARD_MONTHS).then(unwrap),
    getCategoryTotals({ category_type: "expense", date_from: since }).then(unwrap),
    listTransactions({ limit: RECENT_LIMIT, offset: 0 }).then(unwrap),
  ]);

  return (
    <DashboardView
      initial={{ monthStart: since, sources, cards, categories, summary, monthly, expenses, recent }}
    />
  );
}
