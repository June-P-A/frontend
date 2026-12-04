import type { UIMessage } from "ai";

import type { ApprovalData } from "./approvals";

export type ChatMessage = UIMessage<
  unknown,
  // The agent asking the user before it acts.
  { approval: ApprovalData },
  {
    // Scripted demo tool.
    runCommand: {
      input: { command: string };
      output: { stdout: string };
    };
    // The coordinator asking the Money Manager (june-backend/agent/agents/money.py).
    ask_money_manager: {
      input: { task: string };
      output: string;
    };
    // A helper the coordinator described itself (june-backend/agent/agents/dynamic.py).
    run_dynamic_agent: {
      input: { instructions: string; tool_names: string[]; task: string };
      output: string;
    };
    // The coordinator asking the Task Manager (june-backend/agent/agents/task.py).
    ask_task_manager: {
      input: { task: string };
      output: string;
    };
    // The coordinator asking the Memorizer (june-backend/agent/agents/memorizer.py).
    ask_memorizer: {
      input: { task: string };
      output: string;
    };
  }
>;

export type ChatPart = ChatMessage["parts"][number];

export type ToolPart = Extract<ChatPart, { type: `tool-${string}` }>;

/** `live` talks to june-backend, `demo` plays the scripted conversation. */
export type ChatMode = "live" | "demo";
