import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { Card } from "@/components/ui";
import { cn } from "@/lib/utils";

type StatCardProps = {
  label: string;
  icon: LucideIcon;
  value: ReactNode;
  hint?: ReactNode;
  iconClassName?: string;
};

export function StatCard({ label, icon: Icon, value, hint, iconClassName }: StatCardProps) {
  return (
    <Card className="gap-2 p-4">
      <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
        <span>{label}</span>
        <Icon className={cn("size-4 text-muted-foreground/70", iconClassName)} aria-hidden />
      </div>
      <div className="text-xl font-semibold tracking-tight">{value}</div>
      {hint && <div className="text-[11px] text-muted-foreground">{hint}</div>}
    </Card>
  );
}
