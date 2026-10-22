"use client";

import { motion, useReducedMotion } from "motion/react";

import {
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
  type ChatMessage as ChatMessageData,
  type ChatPart,
} from "@/lib/ai";

type ChatMessageProps = {
  message: ChatMessageData;
  streaming?: boolean;
};

export function ChatMessage({ message, streaming = false }: ChatMessageProps) {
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
          />
        ))}
      </MessageContent>
    </Message>
  );
}

function MessagePart({
  part,
  animating,
}: {
  part: ChatPart;
  animating: boolean;
}) {
  if (part.type === "reasoning") {
    return (
      <Reasoning isStreaming={part.state === "streaming"}>
        <ReasoningTrigger />
        <ReasoningContent>{part.text}</ReasoningContent>
      </Reasoning>
    );
  }

  if (part.type === "tool-runCommand") {
    return (
      <Tool>
        <ToolHeader
          type={part.type}
          state={part.state}
          title={part.input?.command}
        />
        <ToolContent>
          <ToolInput input={part.input} />
          <ToolOutput output={part.output?.stdout} errorText={part.errorText} />
        </ToolContent>
      </Tool>
    );
  }

  if (part.type === "text") {
    return <MessageResponse isAnimating={animating}>{part.text}</MessageResponse>;
  }

  return null;
}
