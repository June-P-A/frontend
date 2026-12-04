import "server-only";

import { backendFetch, toResult } from "@/lib/finance/api.server";
import type { ActionResult } from "@/lib/finance";

import type { AgentAssignment, LLMModel } from "./models";

export function listModels(): Promise<ActionResult<LLMModel[]>> {
  return toResult(() => backendFetch<LLMModel[]>("/llm-models"));
}

export function listAgentModels(): Promise<ActionResult<AgentAssignment[]>> {
  return toResult(() => backendFetch<AgentAssignment[]>("/agent-models"));
}
