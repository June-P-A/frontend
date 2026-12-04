"use server";

import { backendFetch, toResult } from "@/lib/finance/api.server";
import type { ActionResult } from "@/lib/finance";
import type {
  AgentAssignment,
  AgentName,
  AssignmentUpdate,
  LLMModel,
  ModelCreate,
  ModelTestResult,
} from "@/lib/ai/models";

const path = (id: string) => `/llm-models/${encodeURIComponent(id)}`;

export async function createModel(data: ModelCreate): Promise<ActionResult<LLMModel>> {
  return toResult(() => backendFetch<LLMModel>("/llm-models", { method: "POST", body: data }));
}

export async function deleteModel(id: string): Promise<ActionResult<void>> {
  return toResult(() => backendFetch<void>(path(id), { method: "DELETE" }));
}

/** Asks the model to call a tool. A model that has to load first can take a while. */
export async function testModel(id: string): Promise<ActionResult<ModelTestResult>> {
  return toResult(() => backendFetch<ModelTestResult>(`${path(id)}/test`, { method: "POST", timeoutMs: 150_000 }));
}

export async function assignAgentModel(agent: AgentName, data: AssignmentUpdate): Promise<ActionResult<AgentAssignment>> {
  return toResult(() => backendFetch<AgentAssignment>(`/agent-models/${encodeURIComponent(agent)}`, { method: "PUT", body: data }));
}
