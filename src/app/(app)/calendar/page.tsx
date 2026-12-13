import { Suspense } from "react";
import { connection } from "next/server";

import { getGoogleStatus } from "@/actions/calendar";
import { CalendarView, ErrorState, PageLoader } from "@/components";

export default function CalendarPage() {
  return (
    <Suspense fallback={<PageLoader label="Loading your calendar…" />}>
      <CalendarContent />
    </Suspense>
  );
}

async function CalendarContent() {
  await connection(); // Whether Google is connected can change at any time.
  const status = await getGoogleStatus();
  if (!status.ok) {
    return <ErrorState title="Couldn't reach June" message={status.error.message} />;
  }
  // Events load in the browser, so moving between weeks doesn't reload the page.
  return <CalendarView initialStatus={status.data} />;
}
