import type { Metadata } from "next";
import { Suspense } from "react";

import { LoginForm } from "@/components";

export const metadata: Metadata = {
  title: "Log in · June AI",
  robots: { index: false, follow: false },
};

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-muted/40 p-4">
      <Suspense>
        <LoginContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function LoginContent({ searchParams }: Readonly<{ searchParams: PageProps<"/login">["searchParams"] }>) {
  const { next } = await searchParams;
  return <LoginForm next={typeof next === "string" ? next : "/"} />;
}
