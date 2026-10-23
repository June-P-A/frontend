import type { UIDataTypes, UIMessage } from "ai";

type CalculatorTool = {
  input: { a: number; b: number };
  output: number;
};

export type ChatMessage = UIMessage<
  unknown,
  UIDataTypes,
  {
    // Scripted demo tool.
    runCommand: {
      input: { command: string };
      output: { stdout: string };
    };
    // Live backend tools (june-backend/agent/tools/calculator.py).
    add: CalculatorTool;
    subtract: CalculatorTool;
    multiply: CalculatorTool;
    divide: CalculatorTool;
  }
>;

export type ChatPart = ChatMessage["parts"][number];

export type ToolPart = Extract<ChatPart, { type: `tool-${string}` }>;

/** `live` talks to june-backend, `demo` plays the scripted conversation. */
export type ChatMode = "live" | "demo";
