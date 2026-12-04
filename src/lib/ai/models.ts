import { z } from "zod";

// Models and which model each agent uses, as served by june-backend (`/llm-models`, `/agent-models`).

const PROVIDER_VALUES = ["ollama", "anthropic", "openai", "google_genai", "deepseek", "openai_compatible"] as const;

export type Provider = (typeof PROVIDER_VALUES)[number];

type Need = "none" | "optional" | "required";

/** `thinking` labels the switch for the model's thinking, for providers that have one. */
export const PROVIDERS: { value: Provider; label: string; address: Need; key: Need; keyHint?: string; thinking?: { label: string; hint: string } }[] = [
  {
    value: "ollama",
    label: "Ollama (on this computer)",
    address: "optional",
    key: "none",
    thinking: { label: "Show the model’s thinking", hint: "Needs a model that supports it." },
  },
  { value: "anthropic", label: "Anthropic (Claude)", address: "none", key: "required" },
  { value: "openai", label: "OpenAI", address: "none", key: "required" },
  { value: "google_genai", label: "Google (Gemini)", address: "none", key: "required" },
  {
    value: "deepseek",
    label: "DeepSeek",
    address: "none",
    key: "optional",
    keyHint: "Leave empty to use DEEPSEEK_API_KEY from the backend's .env.",
    thinking: { label: "Thinking mode", hint: "Thinks before answering: better at harder requests, but slower." },
  },
  { value: "openai_compatible", label: "OpenAI-compatible server", address: "required", key: "optional" },
];

export const providerLabel = (provider: Provider) =>
  PROVIDERS.find((item) => item.value === provider)?.label ?? provider;

export type AgentName = "coordinator" | "money" | "memorizer" | "task" | "dynamic";

export const AGENTS: { value: AgentName; label: string; description: string }[] = [
  { value: "coordinator", label: "Coordinator", description: "Talks to you and decides what to do." },
  { value: "money", label: "Money Manager", description: "Looks up your accounts and spending, and records transactions." },
  { value: "memorizer", label: "Memorizer", description: "Keeps the notes you ask it to, and sends reminders to your Telegram." },
  { value: "task", label: "Task Manager", description: "Looks at and changes the events in your Google Calendar." },
  { value: "dynamic", label: "Dynamic helper", description: "A one-off helper the Coordinator describes for jobs that cross several areas." },
];

export type LLMModel = {
  id: string;
  label: string;
  provider: Provider;
  model_name: string;
  base_url: string | null;
  has_api_key: boolean;
  temperature: number;
  reasoning: boolean;
  /** `null` until the model has been tested. */
  supports_tools: boolean | null;
  /** Runs on this computer, so nothing you type leaves it. */
  is_local: boolean;
  created_at: string;
  updated_at: string;
};

export type AgentAssignment = {
  agent: AgentName;
  model_id: string;
  fallback_model_id: string | null;
  updated_at: string;
};

export type ModelTestResult = {
  ok: boolean;
  supports_tools: boolean | null;
  latency_ms: number;
  error: string | null;
};

export type ModelCreate = {
  label: string;
  provider: Provider;
  model_name: string;
  base_url: string | null;
  api_key: string | null;
  reasoning: boolean;
};

/** The provider is fixed. `api_key: null` removes the saved key; leaving it out keeps it. */
export type ModelUpdate = Partial<{
  label: string;
  model_name: string;
  base_url: string | null;
  api_key: string | null;
  temperature: number;
  reasoning: boolean;
}>;

export type AssignmentUpdate = { model_id: string; fallback_model_id: string | null };

export const modelFormSchema = z
  .object({
    provider: z.enum(PROVIDER_VALUES),
    label: z.string().trim().min(1, "Enter a name").max(80, "Use 80 characters or fewer"),
    model_name: z.string().trim().min(1, "Enter the model's name").max(200),
    base_url: z.string().trim(),
    /** Empty when editing means "keep the saved key". */
    api_key: z.string().trim(),
    reasoning: z.boolean(),
    temperature: z.number({ error: "Enter a number" }).min(0, "Use 0 to 2").max(2, "Use 0 to 2"),
    /** Editing only: a key is saved already, so leaving the field empty is fine. */
    has_key: z.boolean(),
    /** Editing only: forget the saved key. */
    remove_key: z.boolean(),
  })
  .superRefine((values, ctx) => {
    const provider = PROVIDERS.find((item) => item.value === values.provider);
    if (!provider) return;
    if (provider.address === "required" && !values.base_url) {
      ctx.addIssue({ code: "custom", path: ["base_url"], message: "Enter the address of the server" });
    } else if (values.base_url && !/^https?:\/\/\S+$/.test(values.base_url)) {
      ctx.addIssue({ code: "custom", path: ["base_url"], message: "Start with http:// or https://" });
    }
    const keepsKey = values.has_key && !values.remove_key;
    if (provider.key === "required" && !values.api_key && !keepsKey) {
      ctx.addIssue({ code: "custom", path: ["api_key"], message: "This provider needs an API key" });
    }
  });

export type ModelFormValues = z.infer<typeof modelFormSchema>;
