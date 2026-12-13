import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

import { getSourceStatement, getTransactionSummary, listCategories, listMoneySources } from "@/actions/finance";
import { PageLoader, SourceStatementView } from "@/components";
import { parseStatementParams, statementQuery, unwrap } from "@/lib/finance";

// The address holds the source's id, which is only known per request; the shared sidebar and tabs read it,
// so this page renders on request rather than being prerendered.
export const instant = false;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Props = PageProps<"/finance/accounts/[id]">;

export default function SourceStatementPage({ params, searchParams }: Props) {
  // The id and the period are only known per request, so they are read inside Suspense.
  return (
    <Suspense fallback={<PageLoader />}>
      <StatementContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function StatementContent({ params, searchParams }: Pick<Props, "params" | "searchParams">) {
  await connection(); // Period filters are relative to now.
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const statementParams = parseStatementParams(await searchParams);
  const query = statementQuery(statementParams);

  const statement = await getSourceStatement(id, query);
  if (!statement.ok && statement.error.code === "not_found") notFound();
  const [summary, sources, categories] = await Promise.all([
    getTransactionSummary({ source_id: id, date_from: query.date_from }).then(unwrap),
    listMoneySources().then(unwrap),
    listCategories().then(unwrap),
  ]);

  return (
    <SourceStatementView
      sourceId={id}
      initial={{ params: statementParams, statement: unwrap(statement), summary, sources, categories }}
    />
  );
}
