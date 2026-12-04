import { BellIcon } from "lucide-react";
import type { Metadata } from "next";

import { PageHeader } from "@/components";

export const metadata: Metadata = {
  title: "Reminders · June AI",
  description: "Reminders June sends to your Telegram.",
};

export default function RemindersLayout({ children }: LayoutProps<"/reminders">) {
  return (
    <div className="flex min-h-dvh flex-col">
      <PageHeader title="Reminders" icon={BellIcon} />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-6 sm:px-8">{children}</main>
    </div>
  );
}
