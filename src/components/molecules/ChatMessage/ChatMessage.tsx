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

/** Title and printable output for any tool, scripted (`runCommand`) or live. */
function describeTool(part: ToolPart) {
  const name = part.type.slice("tool-".length);
  const input = part.input as Record<string, unknown> | undefined;
  const raw = part.output;
  const output =
    raw !== null && typeof raw === "object" && "stdout" in raw
      ? raw.stdout
      : raw;

  return {
    title:
      typeof input?.command === "string"
        ? input.command
        : input
          ? `${name}(${Object.values(input).join(", ")})`
          : name,
    // Stringified so falsy results such as 0 still render.
    output: output === undefined ? undefined : String(output),
  };
}
