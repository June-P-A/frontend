import type { ChatMessage } from "./types";

// What the agent asks before it acts, as served by june-backend (`data-approval` parts of the chat stream).

export type ApprovalDecision = "approve" | "edit" | "reject";

export type ApprovalData = {
  interruptId: string;
  /** `action`: a change to approve, edit or reject. `confirm`: a deletion to confirm. */
  kind: "action" | "confirm";
  tool: string;
  args?: Record<string, unknown>;
  message?: string;
  decisions: ApprovalDecision[];
  /** Set once the question has been answered. */
  decision?: ApprovalDecision;
};

export type ApprovalAnswer =
  | { type: "approve" }
  | { type: "edit"; args: Record<string, unknown> }
  | { type: "reject" };

/** The questions still waiting for an answer: the ones in the newest reply that have no decision yet. */
export function waitingApprovals(messages: ChatMessage[]): ApprovalData[] {
  const last = messages.at(-1);
  if (last?.role !== "assistant") return [];
  return last.parts.flatMap((part) =>
    part.type === "data-approval" && !part.data.decision ? [part.data] : [],
  );
}

/** `update_transaction` -> `Update transaction`. */
export function humanize(name: string) {
  const text = name.replaceAll("_", " ").trim();
  return text.charAt(0).toUpperCase() + text.slice(1);
}
