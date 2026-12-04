"use client";

import { CheckIcon, ShieldQuestionIcon, XIcon } from "lucide-react";
import { useState } from "react";

import { Button, Textarea } from "@/components/ui";
import { humanize, type ApprovalAnswer, type ApprovalData } from "@/lib/ai";

type ApprovalCardProps = {
  approval: ApprovalData;
  /** The answer picked here while the other questions are still waiting. */
  chosen?: ApprovalAnswer;
  disabled?: boolean;
  onAnswer: (answer: ApprovalAnswer) => void;
};

const RESULT = {
  approve: "Approved",
  edit: "Approved with your changes",
  reject: "Rejected",
} as const;

/** The agent asking before it changes something: approve, change it first, or reject. */
export function ApprovalCard({ approval, chosen, disabled, onAnswer }: ApprovalCardProps) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(() => JSON.stringify(approval.args ?? {}, null, 2));
  const [problem, setProblem] = useState<string | null>(null);

  const answered = approval.decision ?? chosen?.type;
  const canEdit = approval.decisions.includes("edit");

  function approveEdited() {
    try {
      const args: unknown = JSON.parse(text);
      if (args === null || typeof args !== "object" || Array.isArray(args)) {
        throw new Error("not an object");
      }
      onAnswer({ type: "edit", args: args as Record<string, unknown> });
    } catch {
      setProblem("Enter the values as a JSON object, e.g. { \"amount\": \"500\" }");
    }
  }

  return (
    <div className="not-prose mb-4 flex w-full flex-col gap-3 rounded-md border bg-muted/30 p-3 text-sm">
      <div className="flex items-center gap-2 font-medium">
        <ShieldQuestionIcon className="size-4 text-yellow-600" />
        {humanize(approval.tool)}
      </div>

      {approval.kind === "confirm" ? (
        <p>{approval.message}</p>
      ) : (
        <dl className="grid grid-cols-[max-content_1fr] gap-x-4 gap-y-1">
          {Object.entries(approval.args ?? {}).map(([key, value]) => (
            <div key={key} className="contents">
              <dt className="text-muted-foreground">{humanize(key)}</dt>
              <dd className="break-all">{typeof value === "string" ? value : JSON.stringify(value)}</dd>
            </div>
          ))}
        </dl>
      )}

      {answered ? (
        <p className="flex items-center gap-1.5 text-muted-foreground">
          {answered === "reject" ? <XIcon className="size-4" /> : <CheckIcon className="size-4" />}
          {RESULT[answered]}
          {!approval.decision && " — waiting for your other answers"}
        </p>
      ) : editing ? (
        <div className="flex flex-col gap-2">
          <Textarea
            value={text}
            onChange={(event) => {
              setText(event.target.value);
              setProblem(null);
            }}
            rows={Math.min(10, text.split("\n").length + 1)}
            className="font-mono text-xs"
            aria-label="Values to use"
            aria-invalid={problem !== null}
          />
          {problem && <p className="text-destructive">{problem}</p>}
          <div className="flex gap-2">
            <Button size="sm" disabled={disabled} onClick={approveEdited}>
              Approve with changes
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setEditing(false)}>
              Cancel
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex gap-2">
          <Button size="sm" disabled={disabled} onClick={() => onAnswer({ type: "approve" })}>
            Approve
          </Button>
          {canEdit && (
            <Button size="sm" variant="outline" disabled={disabled} onClick={() => setEditing(true)}>
              Edit
            </Button>
          )}
          <Button size="sm" variant="outline" disabled={disabled} onClick={() => onAnswer({ type: "reject" })}>
            Reject
          </Button>
        </div>
      )}
    </div>
  );
}
