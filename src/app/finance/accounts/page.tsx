import { connection } from "next/server";

import { listCards, listMoneySources } from "@/actions/finance";
import { AccountsView } from "@/components";
import { unwrap } from "@/lib/finance";

export default async function FinanceAccountsPage() {
  await connection();
  const [sources, cards] = await Promise.all([listMoneySources().then(unwrap), listCards().then(unwrap)]);
  return <AccountsView initial={{ sources, cards }} />;
}
