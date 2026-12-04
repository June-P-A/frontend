"use client";

import { motion, useReducedMotion } from "motion/react";

import {
  ApprovalCard,
  Message,
  MessageContent,
  MessageResponse,
  Reasoning,
  ReasoningContent,
  ReasoningTrigger,
  Tool,
  ToolContent,
  ToolHeader,
  ToolInput,
  ToolOutput,
} from "@/components";
import {
  getMessageText,
  humanize,
  type ApprovalAnswer,
  type ChatMessage as ChatMessageData,
  type ChatPart,
  type ToolPart,
} from "@/lib/ai";

type ChatMessageProps = {
  message: ChatMessageData;
  streaming?: boolean;
  /** Answers picked for the agent's questions that are not sent yet, by question id. */
  chosen?: Record<string, ApprovalAnswer>;
  /** Stops the answer buttons, e.g. while a reply is being written. */
  approvalsDisabled?: boolean;
  onAnswer?: (interruptId: string, answer: ApprovalAnswer) => void;
};

export function ChatMessage({
  message,
  streaming = false,
  chosen,
  approvalsDisabled,
  onAnswer,
}: ChatMessageProps) {
  const shouldReduceMotion = useReducedMotion();

  if (message.role === "user") {
    return (
      <motion.div
        initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, ease: "easeOut" }}
      >
        <Message from="user">
          <MessageContent>{getMessageText(message)}</MessageContent>
        </Message>
      </motion.div>
    );
  }

  const lastIndex = message.parts.length - 1;

  return (
    <Message from="assistant">
      <MessageContent>
        {message.parts.map((part, index) => (
          <MessagePart
            key={index}
            part={part}
            animating={streaming && index === lastIndex}
            chosen={chosen}
            approvalsDisabled={approvalsDisabled}
            onAnswer={onAnswer}
          />
        ))}
      </MessageContent>
    </Message>
  );
}

function MessagePart({
  part,
  animating,
  chosen,
  approvalsDisabled,
  onAnswer,
}: {
  part: ChatPart;
  animating: boolean;
  chosen?: Record<string, ApprovalAnswer>;
  approvalsDisabled?: boolean;
  onAnswer?: (interruptId: string, answer: ApprovalAnswer) => void;
}) {
  if (part.type === "reasoning") {
    return (
      <Reasoning isStreaming={part.state === "streaming"}>
        <ReasoningTrigger />
        <ReasoningContent>{part.text}</ReasoningContent>
      </Reasoning>
    );
  }

  if (part.type === "data-approval") {
    const { interruptId } = part.data;
    return (
      <ApprovalCard
        approval={part.data}
        chosen={chosen?.[interruptId]}
        disabled={approvalsDisabled}
        onAnswer={(answer) => onAnswer?.(interruptId, answer)}
      />
    );
  }

  if (isToolPart(part)) {
    const { title, output } = describeTool(part);
    return (
      <Tool>
        <ToolHeader type={part.type} state={part.state} title={title} />
        <ToolContent>
          <ToolInput input={part.input} />
          <ToolOutput output={output} errorText={part.errorText} />
        </ToolContent>
      </Tool>
    );
  }

  if (part.type === "text") {
    return <MessageResponse isAnimating={animating}>{part.text}</MessageResponse>;
  }

  return null;
}

function isToolPart(part: ChatPart): part is ToolPart {
  return part.type.startsWith("tool-");
}

// The agents the Coordinator hands work to, by the name of the tool that calls them.
const AGENT_TOOLS: Record<string, string> = {
  ask_money_manager: "Money Manager",
  ask_memorizer: "Memorizer",
  ask_task_manager: "Task Manager",
  run_dynamic_agent: "Helper",
};

const MAX_TITLE = 90;
const clip = (text: string) => (text.length > MAX_TITLE ? `${text.slice(0, MAX_TITLE - 1)}…` : text);

function toolTitle(name: string, input: Record<string, unknown> | undefined): string {
  if (typeof input?.command === "string") return input.command; // the scripted demo
  const agent = AGENT_TOOLS[name];
  if (agent) return typeof input?.task === "string" ? `${agent}: ${clip(input.task)}` : agent;
  return humanize(name);
}

/** Title and printable output for any tool, scripted (`runCommand`) or live. */
function describeTool(part: ToolPart) {
  const name = part.type.slice("tool-".length);
  const input = part.input as Record<string, unknown> | undefined;
  const raw = part.output;
  const output = raw !== null && typeof raw === "object" && "stdout" in raw ? raw.stdout : raw;

  return {
    title: toolTitle(name, input),
    // Objects (e.g. a list of transactions) are shown as JSON; text as it is.
    output: output === undefined ? undefined : typeof output === "object" ? JSON.stringify(output, null, 2) : String(output),
  };
}
