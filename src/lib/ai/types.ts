import type { UIDataTypes, UIMessage } from "ai";

export type ChatMessage = UIMessage<
  unknown,
  UIDataTypes,
  {
    runCommand: {
      input: { command: string };
      output: { stdout: string };
    };
  }
>;

export type ChatPart = ChatMessage["parts"][number];

export type ToolPart = Extract<ChatPart, { type: "tool-runCommand" }>;
