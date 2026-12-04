import { NotebookPenIcon } from "lucide-react";
import type { Metadata } from "next";

import { PageHeader } from "@/components";

export const metadata: Metadata = {
  title: "Notes · June AI",
  description: "What June remembers for you.",
};

export default function NotesLayout({ children }: LayoutProps<"/notes">) {
  return (
    <div className="flex min-h-dvh flex-col">
      <PageHeader title="Notes" icon={NotebookPenIcon} />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-8">{children}</main>
    </div>
  );
}
