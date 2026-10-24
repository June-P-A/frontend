"use client";

import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";

import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui";
import { formatCompact, formatMonth, formatMoney, type MonthlyCashflow } from "@/lib/finance";

const config = {
  // zinc-900 / zinc-400, matching the reference design.
  inflow: { label: "Inflow", color: "#18181b" },
  outflow: { label: "Outflow", color: "#a1a1aa" },
} satisfies ChartConfig;

export function CashflowChart({ data }: { data: MonthlyCashflow[] }) {
  const rows = data.map((row) => ({
    month: formatMonth(row.month),
    inflow: Number(row.inflow),
    outflow: Number(row.outflow),
  }));

  return (
    <ChartContainer config={config} className="aspect-auto h-56 w-full">
      <LineChart data={rows} margin={{ left: 4, right: 12, top: 8 }}>
        <CartesianGrid vertical={false} strokeDasharray="3 3" />
        <XAxis dataKey="month" tickLine={false} axisLine={false} tickMargin={8} className="font-mono" />
        <YAxis tickLine={false} axisLine={false} width={48} tickFormatter={formatCompact} className="font-mono" />
        <ChartTooltip
          content={
            <ChartTooltipContent
              formatter={(value, name) => (
                <div className="flex w-full justify-between gap-4">
                  <span className="text-muted-foreground">{config[name as keyof typeof config]?.label ?? name}</span>
                  <span className="font-mono">{formatMoney(Number(value).toFixed(2))}</span>
                </div>
              )}
            />
          }
        />
        <ChartLegend content={<ChartLegendContent />} />
        <Line dataKey="inflow" type="monotone" stroke="var(--color-inflow)" strokeWidth={2} dot={{ r: 3 }} />
        <Line
          dataKey="outflow"
          type="monotone"
          stroke="var(--color-outflow)"
          strokeWidth={2}
          strokeDasharray="4 3"
          dot={{ r: 3 }}
        />
      </LineChart>
    </ChartContainer>
  );
}
