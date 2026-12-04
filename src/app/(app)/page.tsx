import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";

import { Chatbot, ErrorState, LottieLoader } from "@/components";
import { isThreadId } from "@/lib/ai";
import { getThreadMessages, listThreads } from "@/lib/ai/threads.server";

export default function Home({ searchParams }: PageProps<"/">) {
  // The thread is named by the URL, which is only known per request, so it is read inside Suspense.
  return (
    <main className="flex flex-1 flex-col">
      <Suspense
        fallback={
          <div className="flex min-h-[60vh] items-center justify-center">
            <LottieLoader label="Loading your conversation…" size="lg" />
          </div>
        }
      >
        <ChatContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function ChatContent({ searchParams }: { searchParams: PageProps<"/">["searchParams"] }) {
  await connection(); // A new conversation gets a random id on every visit.
  const { thread } = await searchParams;
  if (!isThreadId(thread)) redirect(`/?thread=${crypto.randomUUID()}`);

  const [history, threads] = await Promise.all([getThreadMessages(thread), listThreads()]);
  // A thread with no messages yet doesn't exist on the backend; that's a new conversation, not an error.
  if (!history.ok && history.error.code !== "not_found") {
    return (
      <div className="mx-auto w-full max-w-3xl p-4 sm:p-8">
        <ErrorState title="Couldn't open this conversation" message="Check that the June backend is running, then reload." />
      </div>
    );
  }

  return (
    <Chatbot
      threadId={thread}
      initialMessages={history.ok ? history.data : []}
      threads={threads.ok ? threads.data : []}
    />
  );
}
