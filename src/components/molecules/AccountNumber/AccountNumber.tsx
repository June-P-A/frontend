"use client";

import { CheckIcon, CopyIcon, EyeIcon, EyeOffIcon } from "lucide-react";
import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";

import { revealAccountNumber } from "@/actions/finance/sources";
import { Button, Spinner } from "@/components/ui";
import { cn } from "@/lib/utils";

const SHOWN_FOR_MS = 30_000;

/** Groups of four digits, easier to read out or check. */
const grouped = (digits: string) => digits.replace(/(\d{4})(?=\d)/g, "$1 ");

type AccountNumberProps = {
  sourceId: string;
  masked: string;
  className?: string;
};

/** "•••• 4821", with buttons to show the full number for 30 seconds and to copy it. */
export function AccountNumber({ sourceId, masked, className }: Readonly<AccountNumberProps>) {
  const [number, setNumber] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [loading, startLoading] = useTransition();

  // Hide it again after a while, so it isn't left on screen.
  useEffect(() => {
    if (!number) return;
    const timer = setTimeout(() => setNumber(null), SHOWN_FOR_MS);
    return () => clearTimeout(timer);
  }, [number]);

  function reveal() {
    startLoading(async () => {
      const result = await revealAccountNumber(sourceId);
      if (result.ok) setNumber(result.data);
      else toast.error(result.error.message);
    });
  }

  async function copy() {
    if (!number) return;
    await navigator.clipboard.writeText(number);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <span className={cn("inline-flex items-center gap-1", className)}>
      <span className="font-mono text-xs tabular-nums" aria-live="polite">
        {number ? grouped(number) : masked}
      </span>
      {number ? (
        <>
          <Button variant="ghost" size="icon-xs" aria-label="Copy account number" onClick={copy}>
            {copied ? <CheckIcon /> : <CopyIcon />}
          </Button>
          <Button variant="ghost" size="icon-xs" aria-label="Hide account number" onClick={() => setNumber(null)}>
            <EyeOffIcon />
          </Button>
        </>
      ) : (
        <Button variant="ghost" size="icon-xs" aria-label="Show account number" disabled={loading} onClick={reveal}>
          {loading ? <Spinner /> : <EyeIcon />}
        </Button>
      )}
    </span>
  );
}
