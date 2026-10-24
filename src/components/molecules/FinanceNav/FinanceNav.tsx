"use client";

import { CreditCardIcon, LandmarkIcon, LayoutDashboardIcon, ReceiptTextIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

const TABS = [
  { href: "/finance", label: "Dashboard", icon: LayoutDashboardIcon },
  { href: "/finance/transactions", label: "Transactions", icon: ReceiptTextIcon },
  { href: "/finance/accounts", label: "Accounts", icon: LandmarkIcon },
  { href: "/finance/cards-categories", label: "Cards & Categories", icon: CreditCardIcon },
] as const;

export function FinanceNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Finance sections" className="-mb-px flex gap-1 overflow-x-auto">
      {TABS.map(({ href, label, icon: Icon }) => {
        const active = href === "/finance" ? pathname === href : pathname.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex shrink-0 items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-medium transition-colors",
              active
                ? "border-foreground text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground",
            )}
          >
            <Icon className="size-4" aria-hidden />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
