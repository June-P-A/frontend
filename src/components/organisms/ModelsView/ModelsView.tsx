"use client";

import { BrainIcon, FlaskConicalIcon, PencilIcon, PlusIcon, Trash2Icon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { assignAgentModel, deleteModel, testModel } from "@/actions/models";
import { EmptyState, SectionHeader } from "@/components/molecules";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Spinner,
} from "@/components/ui";
import { AGENTS, providerLabel, type AgentAssignment, type AgentName, type LLMModel } from "@/lib/ai";
import type { ActionResult } from "@/lib/api";
import { ModelFormDialog } from "../ModelFormDialog";

const NONE = "none";

type ModelsViewProps = {
  models: LLMModel[];
  assignments: AgentAssignment[];
};

export function ModelsView({ models, assignments }: Readonly<ModelsViewProps>) {
  const router = useRouter();
  // `{}` adds a model; `{ model }` edits it.
  const [editing, setEditing] = useState<{ model?: LLMModel } | null>(null);
  // What is being worked on, so only that control shows progress.
  const [busy, setBusy] = useState<string | null>(null);
  const byId = new Map(models.map((model) => [model.id, model]));

  async function run<T>(key: string, call: () => Promise<ActionResult<T>>, onSuccess: (data: T) => void) {
    setBusy(key);
    const result = await call();
    setBusy(null);
    if (!result.ok) {
      toast.error(result.error.message);
      return;
    }
    onSuccess(result.data);
    router.refresh();
  }

  function assign(agent: AgentName, modelId: string, fallbackId: string | null) {
    return run(
      `agent:${agent}`,
      () => assignAgentModel(agent, { model_id: modelId, fallback_model_id: fallbackId }),
      () => toast.success("Saved. It applies from the next message."),
    );
  }

  function test(model: LLMModel) {
    return run(`test:${model.id}`, () => testModel(model.id), (result) => {
      if (!result.ok) toast.error(`Couldn't reach ${model.label}: ${result.error}`);
      else if (result.supports_tools) toast.success(`${model.label} works with tools (${(result.latency_ms / 1000).toFixed(1)}s).`);
      else toast.warning(`${model.label} answered but can't call tools, so no agent can use it.`);
    });
  }

  function remove(model: LLMModel) {
    return run(`delete:${model.id}`, () => deleteModel(model.id), () => toast.success(`Removed ${model.label}.`));
  }

  return (
    <div className="flex flex-col gap-8">
      <SectionHeader
        as="h1"
        title="Models"
        description="Add the models your agents can use, then choose one for each agent."
        action={
          <Button size="sm" onClick={() => setEditing({})}>
            <PlusIcon data-icon="inline-start" /> Add model
          </Button>
        }
      />

      <section className="flex flex-col gap-4">
        <SectionHeader title="Agents" description="Every agent calls tools, so only models that passed the tool test can be chosen." />
        {AGENTS.map((agent) => {
          const assignment = assignments.find((item) => item.agent === agent.value);
          const chosen = assignment ? byId.get(assignment.model_id) : undefined;
          const fallback = assignment?.fallback_model_id ? byId.get(assignment.fallback_model_id) : undefined;
          const saving = busy === `agent:${agent.value}`;
          const options = (skip?: string) =>
            models
              .filter((model) => model.id !== skip)
              .map((model) => (
                <SelectItem key={model.id} value={model.id} disabled={model.supports_tools !== true}>
                  {model.label}
                  {model.supports_tools !== true && " (test first)"}
                </SelectItem>
              ));
          return (
            <Card key={agent.value}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  {agent.label} {saving && <Spinner />}
                </CardTitle>
                <p className="text-xs text-muted-foreground">{agent.description}</p>
              </CardHeader>
              <CardContent className="grid gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor={`${agent.value}-model`} className="text-xs font-medium">
                    Model
                  </label>
                  <Select
                    value={assignment?.model_id ?? ""}
                    disabled={saving}
                    onValueChange={(id) => assign(agent.value, id, id === assignment?.fallback_model_id ? null : (assignment?.fallback_model_id ?? null))}
                  >
                    <SelectTrigger id={`${agent.value}-model`} className="w-full">
                      <SelectValue placeholder="Choose a model" />
                    </SelectTrigger>
                    <SelectContent>{options()}</SelectContent>
                  </Select>
                  {chosen && (
                    <p className="text-xs text-muted-foreground">
                      {chosen.is_local ? "Runs on this computer." : "Hosted: your messages are sent to the provider."}
                    </p>
                  )}
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor={`${agent.value}-fallback`} className="text-xs font-medium">
                    If that fails, use (optional)
                  </label>
                  <Select
                    value={assignment?.fallback_model_id ?? NONE}
                    disabled={saving || !assignment}
                    onValueChange={(id) => assignment && assign(agent.value, assignment.model_id, id === NONE ? null : id)}
                  >
                    <SelectTrigger id={`${agent.value}-fallback`} className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={NONE}>No fallback</SelectItem>
                      {options(assignment?.model_id)}
                    </SelectContent>
                  </Select>
                  {chosen?.is_local && fallback && !fallback.is_local && (
                    <p className="text-xs text-amber-600 dark:text-amber-400">
                      If the main model fails, your messages will be sent to {fallback.label}, which is hosted.
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </section>

      <section className="flex flex-col gap-4">
        <SectionHeader title="Your models" />
        {models.length === 0 ? (
          <EmptyState icon={FlaskConicalIcon} title="No models yet" description="Add a model to get started." />
        ) : (
          <div className="flex flex-col divide-y rounded-lg border">
            {models.map((model) => {
              const inUse = assignments.some((item) => item.model_id === model.id || item.fallback_model_id === model.id);
              return (
                <div key={model.id} className="flex flex-wrap items-center gap-3 p-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{model.label}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {providerLabel(model.provider)} · {model.model_name}
                    </p>
                  </div>
                  <Badge variant="outline">{model.is_local ? "On this computer" : "Hosted"}</Badge>
                  {model.reasoning && (
                    <Badge variant="outline" className="gap-1">
                      <BrainIcon /> Thinking
                    </Badge>
                  )}
                  {model.supports_tools === null && <Badge variant="outline">Not tested</Badge>}
                  {model.supports_tools === true && <Badge variant="secondary">Tools OK</Badge>}
                  {model.supports_tools === false && <Badge variant="destructive">No tool support</Badge>}
                  <Button size="sm" variant="outline" onClick={() => test(model)} disabled={busy === `test:${model.id}`}>
                    {busy === `test:${model.id}` ? <Spinner data-icon="inline-start" /> : <FlaskConicalIcon data-icon="inline-start" />}
                    Test
                  </Button>
                  <Button size="icon" variant="ghost" aria-label={`Edit ${model.label}`} title="Edit" onClick={() => setEditing({ model })}>
                    <PencilIcon />
                  </Button>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label={`Remove ${model.label}`}
                        title={inUse ? "An agent is using this model" : "Remove"}
                        disabled={inUse || busy === `delete:${model.id}`}
                      >
                        <Trash2Icon />
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Remove {model.label}?</AlertDialogTitle>
                        <AlertDialogDescription>
                          Its settings and saved API key are deleted. Conversations are not affected.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={() => remove(model)}>Remove</AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <ModelFormDialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)} model={editing?.model} />
    </div>
  );
}
