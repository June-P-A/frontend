import { Suspense } from "react";
import { connection } from "next/server";

import { getCategoryTotals, listCategories } from "@/actions/finance";
import { CategoriesView, PageLoader } from "@/components";
import { monthStart, unwrap } from "@/lib/finance";

export default function FinanceCategoriesPage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <CategoriesContent />
    </Suspense>
  );
}

async function CategoriesContent() {
  await connection(); // "This month" totals depend on now.
  const since = monthStart();
  const [categories, expenseTotals, incomeTotals] = await Promise.all([
    listCategories().then(unwrap),
    getCategoryTotals({ category_type: "expense", date_from: since }).then(unwrap),
    getCategoryTotals({ category_type: "income", date_from: since }).then(unwrap),
  ]);
  return <CategoriesView initial={{ monthStart: since, categories, expenseTotals, incomeTotals }} />;
}
