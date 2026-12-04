import { cn } from "@/lib/utils";
import { formatMoney, moneySign, toCents } from "@/lib/finance";

// Neutral shades from darkest to lightest; extra items reuse the last shade.
const SHADES = ["bg-foreground", "bg-foreground/65", "bg-foreground/40", "bg-foreground/25"];

export type Share = { id: string; label: string; value: string };

function percentages(items: Share[]) {
  const values = items.map((item) => (moneySign(item.value) > 0 ? Number(toCents(item.value)) : 0));
  const total = values.reduce((sum, value) => sum + value, 0);
  return values.map((value) => (total ? (value / total) * 100 : 0));
}

const shade = (index: number) => SHADES[Math.min(index, SHADES.length - 1)];

/** One stacked bar with a legend: how a total splits across items (e.g. balances per source). */
export function SegmentedBar({ items }: { items: Share[] }) {
  const shares = percentages(items);
  return (
    <div className="flex flex-col gap-3">
      <div className="flex h-2 w-full gap-0.5 overflow-hidden rounded-full bg-muted">
        {items.map((item, index) =>
          shares[index] > 0 ? (
            <div
              key={item.id}
              className={cn("h-full", shade(index))}
              style={{ width: `${shares[index]}%` }}
              title={`${item.label} ${shares[index].toFixed(1)}%`}
            />
          ) : null,
        )}
      </div>
      <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
        {items.map((item, index) => (
          <div key={item.id} className="flex min-w-0 items-center gap-1.5">
            <span className={cn("size-2 shrink-0 rounded-full", shade(index))} />
            <span className="truncate text-muted-foreground">{item.label}</span>
            <span className="ml-auto font-mono font-medium">{shares[index].toFixed(1)}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/** One progress bar per item, labelled with its amount and share of the total. */
export function ShareList({ items }: { items: Share[] }) {
  const shares = percentages(items);
  return (
    <div className="flex flex-col gap-3.5">
      {items.map((item, index) => (
        <div key={item.id} className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="truncate font-medium">{item.label}</span>
            <span className="shrink-0 font-mono text-[11px] text-muted-foreground">
              {shares[index].toFixed(0)}% • {formatMoney(item.value)}
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <div className={cn("h-full rounded-full", shade(index))} style={{ width: `${shares[index]}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}
