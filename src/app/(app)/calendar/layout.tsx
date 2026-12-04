import { CalendarDaysIcon } from "lucide-react";
import type { Metadata } from "next";

import { PageHeader } from "@/components";

export const metadata: Metadata = {
  title: "Calendar · June AI",
  description: "Your Google Calendar agenda.",
};

export default function CalendarLayout({ children }: LayoutProps<"/calendar">) {
  return (
    <div className="flex min-h-dvh flex-col">
      <PageHeader title="Calendar" icon={CalendarDaysIcon} />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-6 sm:px-8">{children}</main>
    </div>
  );
}
