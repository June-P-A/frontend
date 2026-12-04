import { Suspense } from "react";
import { connection } from "next/server";

import { listNotes } from "@/actions/notes";
import { ErrorState, NotesView, PageLoader } from "@/components";

export default function NotesPage() {
  return (
    <Suspense fallback={<PageLoader />}>
      <NotesContent />
    </Suspense>
  );
}

async function NotesContent() {
  await connection(); // June saves notes from chat too, so they are read fresh.
  const notes = await listNotes();
  if (!notes.ok) {
    return <ErrorState title="Couldn't load your notes" message={notes.error.message} />;
  }
  return <NotesView initial={notes.data} />;
}
