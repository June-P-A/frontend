import { Suspense } from "react";
import { connection } from "next/server";

import { getGoogleStatus } from "@/actions/calendar";
import { getDelivery } from "@/actions/reminders";
import { ConnectionsView, ErrorState, PageLoader } from "@/components";

export default function ConnectionsPage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <ConnectionsContent />
    </Suspense>
  );
}

async function ConnectionsContent() {
  await connection();
  const [delivery, google] = await Promise.all([getDelivery(), getGoogleStatus()]);
  if (!delivery.ok) return <ErrorState title="Couldn't reach June" message={delivery.error.message} />;
  if (!google.ok) return <ErrorState title="Couldn't reach June" message={google.error.message} />;
  return <ConnectionsView initial={{ delivery: delivery.data, google: google.data }} />;
}
