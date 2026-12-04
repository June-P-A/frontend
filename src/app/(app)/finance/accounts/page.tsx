import { Suspense } from "react";
import { connection } from "next/server";

import { listCards, listMoneySources } from "@/actions/finance";
import { AccountsView, PageLoader } from "@/components";
import { unwrap } from "@/lib/finance";

export default function FinanceAccountsPage() {
  // Data is read per request, so it loads inside Suspense and the page shell can render first.
  return (
    <Suspense fallback={<PageLoader />}>
      <AccountsContent />
    </Suspense>
  );
}

async function AccountsContent() {
  await connection();
  const [sources, cards] = await Promise.all([listMoneySources().then(unwrap), listCards().then(unwrap)]);
  return <AccountsView initial={{ sources, cards }} />;
}
