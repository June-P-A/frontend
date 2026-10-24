import { MessageSquareIcon, WalletIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { Badge, Button, FinanceNav, QuickRecordButton } from "@/components";
import { FinanceProviders } from "./providers";

export const metadata: Metadata = {
  title: "Finance · June AI",
  description: "Track money sources, cards, categories and transactions.",
};

export default function FinanceLayout({ children }: LayoutProps<"/finance">) {
  return (
    <FinanceProviders>
      <div className="flex min-h-dvh flex-col bg-zinc-50/60">
        <header className="sticky top-0 z-30 border-b bg-background/90 backdrop-blur">
          <div className="mx-auto flex max-w-7xl flex-col gap-1 px-4 pt-3 sm:px-8">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                  <WalletIcon className="size-4" aria-hidden />
                </div>
                <span className="text-sm font-semibold tracking-tight">Finance</span>
                <Badge variant="outline" className="font-mono text-[11px]">
                  LKR
                </Badge>
              </div>
              <div className="flex items-center gap-2">
                <Button asChild variant="ghost" size="sm">
                  <Link href="/">
                    <MessageSquareIcon data-icon="inline-start" /> Chat
                  </Link>
                </Button>
                <QuickRecordButton />
              </div>
            </div>
            <FinanceNav />
          </div>
        </header>
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-8">{children}</main>
      </div>
    </FinanceProviders>
  );
}
