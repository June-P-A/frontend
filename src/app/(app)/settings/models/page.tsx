import { Suspense } from "react";
import { connection } from "next/server";

import { ErrorState, LottieLoader, ModelsView } from "@/components";
import { listAgentModels, listModels } from "@/lib/ai/models.server";

export default function ModelsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center">
          <LottieLoader label="Loading your models…" size="lg" />
        </div>
      }
    >
      <ModelsContent />
    </Suspense>
  );
}

async function ModelsContent() {
  await connection(); // Models change from the settings page itself, so this is always read fresh.
  const [models, assignments] = await Promise.all([listModels(), listAgentModels()]);
  if (!models.ok || !assignments.ok) {
    return <ErrorState title="Couldn't load your models" message="Check that the June backend is running, then reload." />;
  }
  return <ModelsView models={models.data} assignments={assignments.data} />;
}
