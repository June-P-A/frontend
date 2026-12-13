"use client";

import { ArrowLeftRightIcon, LandmarkIcon, PencilIcon, PlusIcon, ReceiptTextIcon, SlidersHorizontalIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { Amount } from "@/components/atoms";
import { EmptyState, QueryErrorBanner, SectionHeader, SegmentedBar, SourceCard } from "@/components/molecules";
import { Button, Card, Label, Switch, Tabs, TabsList, TabsTrigger } from "@/components/ui";
import { useMoneySources, useUpdateMoneySource } from "@/hooks/finance";
import {
  SOURCE_TYPE_LABELS,
  moneySign,
  sumMoney,
  type MoneySource,
  type SourceType,
} from "@/lib/finance";
import { AdjustmentDialog } from "../AdjustmentDialog";
import { MoneySourceFormDialog } from "../MoneySourceFormDialog";
import { TransferDialog } from "../TransferDialog";

type TypeFilter = SourceType | "all";
const TYPE_TABS: { value: TypeFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "bank", label: "Banks" },
  { value: "ewallet", label: "E-Wallets" },
  { value: "cash", label: "Cash" },
];

export type AccountsData = { sources: MoneySource[] };

export function AccountsView({ initial }: Readonly<{ initial: AccountsData }>) {
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [sourceDialog, setSourceDialog] = useState<{ source?: MoneySource } | null>(null);
  const [adjusting, setAdjusting] = useState<MoneySource | null>(null);
  const [transferring, setTransferring] = useState(false);

  const sources = useMoneySources(initial.sources);
  const update = useUpdateMoneySource();

  const all = sources.data ?? [];
  const visible = typeFilter === "all" ? all : all.filter((source) => source.source_type === typeFilter);
  const active = all.filter((source) => source.is_active);
  const total = sumMoney(active.map((source) => source.current_balance));
  const distribution = active
    .filter((source) => moneySign(source.current_balance) > 0)
    .map((source) => ({ id: source.id, label: source.name, value: source.current_balance }));

  return (
    <div className="flex flex-col gap-6">
      <SectionHeader
        as="h1"
        title="Accounts"
        description="Bank accounts, e-wallets and cash. Balances change only through completed transactions."
        action={
          <>
            <Button size="sm" variant="outline" onClick={() => setTransferring(true)} disabled={active.length < 2}>
              <ArrowLeftRightIcon data-icon="inline-start" /> Transfer money
            </Button>
            <Button size="sm" onClick={() => setSourceDialog({})}>
              <PlusIcon data-icon="inline-start" /> Add money source
            </Button>
          </>
        }
      />

      <QueryErrorBanner queries={[sources]} />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs value={typeFilter} onValueChange={(value) => setTypeFilter(value as TypeFilter)}>
          <TabsList>
            {TYPE_TABS.map((tab) => (
              <TabsTrigger key={tab.value} value={tab.value} className="text-xs">
                {tab.label}
                <span className="font-mono text-[11px] text-muted-foreground">
                  {tab.value === "all" ? all.length : all.filter((source) => source.source_type === tab.value).length}
                </span>
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <div className="flex items-center gap-2 text-xs">
          <span className="text-muted-foreground">Total of active sources</span>
          <Amount value={total} className="rounded-md border bg-card px-2.5 py-1 text-sm font-semibold" />
        </div>
      </div>

      {visible.length === 0 ? (
        <EmptyState
          icon={LandmarkIcon}
          title={all.length === 0 ? "No money sources yet" : `No ${SOURCE_TYPE_LABELS[typeFilter as SourceType]} sources`}
          description="Add one to start recording transactions against it."
          action={
            <Button size="sm" onClick={() => setSourceDialog({})}>
              Add money source
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {visible.map((source) => (
            <SourceCard
              key={source.id}
              source={source}
              href={`/finance/accounts/${source.id}`}
              headerAction={
                <div className="flex items-center gap-1.5">
                  <Label htmlFor={`active-${source.id}`} className="text-[11px] font-normal text-muted-foreground">
                    {source.is_active ? "Active" : "Inactive"}
                  </Label>
                  <Switch
                    id={`active-${source.id}`}
                    checked={source.is_active}
                    disabled={update.isPending && update.variables?.id === source.id}
                    onCheckedChange={(checked) => update.mutate({ id: source.id, data: { is_active: checked } })}
                  />
                </div>
              }
              footer={
                <>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Button size="xs" variant="outline" onClick={() => setAdjusting(source)} disabled={!source.is_active}>
                      <SlidersHorizontalIcon data-icon="inline-start" /> Adjust
                    </Button>
                    <Button size="xs" variant="outline" onClick={() => setSourceDialog({ source })}>
                      <PencilIcon data-icon="inline-start" /> Edit
                    </Button>
                    <Button asChild size="xs" variant="outline">
                      <Link href={`/finance/accounts/${source.id}`}>
                        <ReceiptTextIcon data-icon="inline-start" /> Statement
                      </Link>
                    </Button>
                  </div>
                </>
              }
            />
          ))}
        </div>
      )}

      {distribution.length > 1 && (
        <Card className="gap-3 p-5">
          <div className="flex flex-col justify-between gap-1 text-xs sm:flex-row sm:items-center">
            <span className="font-semibold">Balance distribution</span>
            <span className="text-muted-foreground">Share of positive balances across active sources</span>
          </div>
          <SegmentedBar items={distribution} />
        </Card>
      )}

      <MoneySourceFormDialog
        open={sourceDialog !== null}
        onOpenChange={(open) => !open && setSourceDialog(null)}
        source={sourceDialog?.source}
      />
      <AdjustmentDialog source={adjusting} onOpenChange={(open) => !open && setAdjusting(null)} />
      <TransferDialog open={transferring} onOpenChange={setTransferring} />
    </div>
  );
}
