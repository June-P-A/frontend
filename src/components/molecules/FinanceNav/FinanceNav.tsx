import { CreditCardIcon, LandmarkIcon, LayoutDashboardIcon, ReceiptTextIcon } from "lucide-react";

import { SubNav, type SubNavTab } from "../SubNav";

const TABS: readonly SubNavTab[] = [
  { href: "/finance", label: "Dashboard", icon: <LayoutDashboardIcon />, exact: true },
  { href: "/finance/transactions", label: "Transactions", icon: <ReceiptTextIcon /> },
  { href: "/finance/accounts", label: "Accounts", icon: <LandmarkIcon /> },
  { href: "/finance/cards-categories", label: "Cards & Categories", icon: <CreditCardIcon /> },
];

export function FinanceNav() {
  return <SubNav tabs={TABS} label="Finance sections" />;
}
