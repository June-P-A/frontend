"use client";

import { PlusIcon } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui";
import { TransactionFormDialog } from "../TransactionFormDialog";

/** Header shortcut that opens the record-transaction dialog from any finance page. */
export function QuickRecordButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button size="sm" onClick={() => setOpen(true)}>
        <PlusIcon data-icon="inline-start" /> Quick record
      </Button>
      <TransactionFormDialog open={open} onOpenChange={setOpen} />
    </>
  );
}
