import { SearchXIcon } from "lucide-react";
import Link from "next/link";

import { Button, EmptyState } from "@/components";

export default function FinanceNotFound() {
  return (
    <EmptyState
      icon={SearchXIcon}
      title="Page not found"
      description="This finance page doesn't exist."
      action={
        <Button asChild size="sm">
          <Link href="/finance">Back to overview</Link>
        </Button>
      }
    />
  );
}
