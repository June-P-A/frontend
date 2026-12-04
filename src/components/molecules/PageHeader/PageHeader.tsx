import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { Separator, SidebarTrigger } from "@/components/ui";
import { cn } from "@/lib/utils";

type PageHeaderProps = {
  title: string;
  icon?: LucideIcon;
  /** Shown next to the title, e.g. a currency badge. */
  badge?: ReactNode;
  actions?: ReactNode;
  /** Tabs under the title, e.g. a section's sub-navigation. */
  nav?: ReactNode;
};

/** The sticky header at the top of a section, with the button that opens and closes the sidebar.
 *  It spans the full width, like the chat's, so the sidebar button is always in the same place. */
export function PageHeader({ title, icon: Icon, badge, actions, nav }: Readonly<PageHeaderProps>) {
  return (
    <header className="sticky top-0 z-30 border-b bg-background/85 backdrop-blur supports-[backdrop-filter]:bg-background/70">
      <div className="flex flex-col px-4 sm:px-6">
        <div className={cn("flex h-14 items-center justify-between gap-3", nav && "h-12")}>
          <div className="flex min-w-0 items-center gap-2">
            <SidebarTrigger className="-ml-1.5" />
            <Separator orientation="vertical" className="mr-1 data-[orientation=vertical]:h-4" />
            {Icon && <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden />}
            <h1 className="truncate text-sm font-semibold tracking-tight">{title}</h1>
            {badge}
          </div>
          {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </div>
        {nav}
      </div>
    </header>
  );
}
