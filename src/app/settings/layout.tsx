import { CpuIcon, PlugIcon, SettingsIcon } from "lucide-react";
import type { Metadata } from "next";

import { PageHeader, SubNav } from "@/components";

export const metadata: Metadata = {
  title: "Settings · June AI",
  description: "Choose the models June's agents use, and connect Telegram and Google Calendar.",
};

const TABS = [
  { href: "/settings/models", label: "Models", icon: <CpuIcon /> },
  { href: "/settings/connections", label: "Connections", icon: <PlugIcon /> },
];

export default function SettingsLayout({ children }: LayoutProps<"/settings">) {
  return (
    <div className="flex min-h-dvh flex-col">
      <PageHeader title="Settings" icon={SettingsIcon} nav={<SubNav tabs={TABS} label="Settings sections" />} />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-6 sm:px-8">{children}</main>
    </div>
  );
}
