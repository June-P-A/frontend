"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export type SubNavTab = {
  href: string;
  label: string;
  /** A rendered icon, e.g. `<CpuIcon />`: tabs come from Server Components, which can't pass components. */
  icon: ReactNode;
  /** Only this exact path, not its children. */
  exact?: boolean;
};

/** Underlined tabs for the pages of one section, e.g. Finance or Settings. */
export function SubNav({ tabs, label }: Readonly<{ tabs: readonly SubNavTab[]; label: string }>) {
  const pathname = usePathname();
  return (
    <nav aria-label={label} className="-mb-px flex gap-1 overflow-x-auto">
      {tabs.map(({ href, label: text, icon, exact }) => {
        const active = exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex shrink-0 items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-medium transition-colors [&_svg]:size-4",
              active ? "border-foreground text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            <span aria-hidden className="contents">
              {icon}
            </span>
            {text}
          </Link>
        );
      })}
    </nav>
  );
}
