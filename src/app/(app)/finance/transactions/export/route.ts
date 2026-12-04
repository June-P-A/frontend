import { backendDownload } from "@/lib/finance/api.server";
import { ledgerQuery, parseLedgerParams } from "@/lib/finance";

/** CSV of the transactions matching the ledger filters in the query string. */
export async function GET(request: Request) {
  const params = parseLedgerParams(new URL(request.url).searchParams);
  return backendDownload("/transactions/export", ledgerQuery(params));
}
