import { Suspense } from "react";
import { connection } from "next/server";

import { getDelivery, listReminders } from "@/actions/reminders";
import { ErrorState, PageLoader, RemindersView } from "@/components";

export default function RemindersPage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <RemindersContent />
    </Suspense>
  );
}

async function RemindersContent() {
  await connection(); // Reminders are sent and created in the background, so they are read fresh.
  const [reminders, delivery] = await Promise.all([listReminders(), getDelivery()]);
  if (!reminders.ok) {
    return <ErrorState title="Couldn't load your reminders" message={reminders.error.message} />;
  }
  return (
    <RemindersView
      initial={{ reminders: reminders.data, delivery: delivery.ok ? delivery.data : { configured: false } }}
    />
  );
}
