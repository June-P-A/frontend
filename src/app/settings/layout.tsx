import { MessageSquareIcon, SlidersHorizontalIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { Button, Toaster } from "@/components";

export const metadata: Metadata = {
  title: "Settings · June AI",
  description: "Choose the models June's agents use.",
};

export default function SettingsLayout({ children }: LayoutProps<"/settings">) {
  return (
    <div className="flex min-h-dvh flex-col bg-zinc-50/60">
      <header className="sticky top-0 z-30 border-b bg-background/90 backdrop-blur">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3 sm:px-8">
          <div className="flex items-center gap-2.5">
            <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <SlidersHorizontalIcon className="size-4" aria-hidden />
            </div>
            <span className="text-sm font-semibold tracking-tight">Settings</span>
          </div>
          <Button asChild variant="ghost" size="sm">
            <Link href="/">
              <MessageSquareIcon data-icon="inline-start" /> Chat
            </Link>
          </Button>
        </div>
      </header>
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-6 sm:px-8">{children}</main>
      <Toaster position="bottom-right" richColors closeButton />
    </div>
  );
}
