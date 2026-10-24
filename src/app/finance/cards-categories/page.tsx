import { Suspense } from "react";
import { connection } from "next/server";

import { getCategoryTotals, listCards, listCategories, listMoneySources } from "@/actions/finance";
import { CardsCategoriesView, PageLoader } from "@/components";
import { monthStart, unwrap } from "@/lib/finance";

export default function FinanceCardsCategoriesPage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <CardsCategoriesContent />
    </Suspense>
  );
}

async function CardsCategoriesContent() {
  await connection(); // "This month" totals depend on now.
  const since = monthStart();
  const [sources, cards, categories, expenseTotals, incomeTotals] = await Promise.all([
    listMoneySources().then(unwrap),
    listCards().then(unwrap),
    listCategories().then(unwrap),
    getCategoryTotals({ category_type: "expense", date_from: since }).then(unwrap),
    getCategoryTotals({ category_type: "income", date_from: since }).then(unwrap),
  ]);

  return (
    <CardsCategoriesView
      initial={{ monthStart: since, sources, cards, categories, expenseTotals, incomeTotals }}
    />
  );
}
