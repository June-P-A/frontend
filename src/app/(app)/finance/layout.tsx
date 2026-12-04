import { WalletIcon } from "lucide-react";
import type { Metadata } from "next";

import { Badge, FinanceNav, PageHeader, QuickRecordButton } from "@/components";

export const metadata: Metadata = {
  title: "Finance · June AI",
  description: "Track money sources, cards, categories and transactions.",
};

export default function FinanceLayout({ children }: LayoutProps<"/finance">) {
  return (
    <div className="flex min-h-dvh flex-col">
      <PageHeader
        title="Finance"
        icon={WalletIcon}
        badge={
          <Badge variant="outline" className="font-mono text-[11px]">
            LKR
          </Badge>
        }
        actions={<QuickRecordButton />}
        nav={<FinanceNav />}
      />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-8">{children}</main>
    </div>
  );
}
