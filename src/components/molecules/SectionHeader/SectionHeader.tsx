import type { ReactNode } from "react";

type SectionHeaderProps = {
  title: string;
  description?: string;
  action?: ReactNode;
  as?: "h1" | "h2";
};

export function SectionHeader({ title, description, action, as: Heading = "h2" }: SectionHeaderProps) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <Heading className={Heading === "h1" ? "text-2xl font-semibold tracking-tight" : "text-sm font-semibold"}>
          {title}
        </Heading>
        {description && <p className="mt-0.5 text-xs text-muted-foreground">{description}</p>}
      </div>
      {action && <div className="flex flex-wrap items-center gap-2">{action}</div>}
    </div>
  );
}
