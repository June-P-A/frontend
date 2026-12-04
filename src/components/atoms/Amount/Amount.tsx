import { cn } from "@/lib/utils";
import { formatMoney, isInflow, moneySign, type TransactionType } from "@/lib/finance";

type AmountProps = {
  value: string;
  /** Signs and colours the value by direction (inflow green, outflow red). */
  type?: TransactionType;
  /** Colours a plain signed value by its own sign. */
  tone?: "auto" | "neutral";
  className?: string;
};

export function Amount({ value, type, tone = "neutral", className }: AmountProps) {
  const signed = type ? (isInflow(type) ? value : `-${value}`) : value;
  const negative = moneySign(signed) < 0;
  const colored = Boolean(type) || tone === "auto";
  return (
    <span
      className={cn(
        "font-mono tabular-nums",
        colored && (negative ? "text-rose-600 dark:text-rose-400" : "text-emerald-600 dark:text-emerald-400"),
        className,
      )}
    >
      {formatMoney(signed, { sign: type ? "always" : "negative" })}
    </span>
  );
}
