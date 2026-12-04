"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ShieldCheckIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { createModel, updateModel } from "@/actions/models";
import { FormField } from "@/components/molecules";
import {
  Button,
  Checkbox,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Spinner,
  Switch,
} from "@/components/ui";
import { modelFormSchema, PROVIDERS, type LLMModel, type ModelFormValues, type ModelUpdate } from "@/lib/ai";
import type { ActionFailure } from "@/lib/api";
import { orNull } from "@/lib/finance";

const FIELDS = ["label", "model_name", "base_url", "api_key", "temperature"] as const;
// The backend forgets that a model passed the tool test when any of these change.
const RETEST: (keyof ModelUpdate)[] = ["model_name", "base_url", "api_key"];

type ModelFormDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Edit this model; omit to add a new one. */
  model?: LLMModel;
};

export function ModelFormDialog({ open, onOpenChange, model }: Readonly<ModelFormDialogProps>) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{model ? `Edit ${model.label}` : "Add a model"}</DialogTitle>
          <DialogDescription>
            {model
              ? "The provider can't be changed. Add a new model to use another one."
              : "Local models run on this computer. Hosted ones send your messages to the provider."}
          </DialogDescription>
        </DialogHeader>
        {open && <ModelForm model={model} onDone={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  );
}

function defaults(model?: LLMModel): ModelFormValues {
  return {
    provider: model?.provider ?? "ollama",
    label: model?.label ?? "",
    model_name: model?.model_name ?? "",
    base_url: model?.base_url ?? "",
    api_key: "",
    reasoning: model?.reasoning ?? false,
    temperature: model?.temperature ?? 0,
    has_key: model?.has_api_key ?? false,
    remove_key: false,
  };
}

/** Only what changed: the backend rejects fields it doesn't expect. */
function changes(model: LLMModel, values: ModelFormValues, thinking: boolean): ModelUpdate {
  const patch: ModelUpdate = {};
  if (values.label !== model.label) patch.label = values.label;
  if (values.model_name !== model.model_name) patch.model_name = values.model_name;
  if (orNull(values.base_url) !== model.base_url) patch.base_url = orNull(values.base_url);
  if (values.temperature !== model.temperature) patch.temperature = values.temperature;
  if (thinking && values.reasoning !== model.reasoning) patch.reasoning = values.reasoning;
  if (values.remove_key) patch.api_key = null;
  else if (values.api_key) patch.api_key = values.api_key;
  return patch;
}

function ModelForm({ model, onDone }: Readonly<{ model?: LLMModel; onDone: () => void }>) {
  const router = useRouter();
  const form = useForm<ModelFormValues>({ resolver: zodResolver(modelFormSchema), defaultValues: defaults(model) });
  const { control, formState, register, setError } = form;
  const chosenProvider = useWatch({ control, name: "provider" });
  const removeKey = useWatch({ control, name: "remove_key" });
  const provider = PROVIDERS.find((item) => item.value === chosenProvider) ?? PROVIDERS[0];
  const error = (name: keyof ModelFormValues) => formState.errors[name]?.message;

  function fail(failure: ActionFailure) {
    for (const issue of failure.fields ?? []) {
      const field = FIELDS.find((name) => name === issue.field);
      if (field) setError(field, { type: "server", message: issue.message });
    }
    toast.error(failure.message);
  }

  async function onSubmit(values: ModelFormValues) {
    if (model) {
      const patch = changes(model, values, !!provider.thinking);
      if (Object.keys(patch).length === 0) return onDone();
      const result = await updateModel(model.id, patch);
      if (!result.ok) return fail(result.error);
      const retest = RETEST.some((field) => field in patch);
      toast.success(retest ? "Saved. Test it again before choosing it for an agent." : "Saved. It applies from the next message.");
    } else {
      const result = await createModel({
        label: values.label,
        provider: values.provider,
        model_name: values.model_name,
        base_url: orNull(values.base_url),
        api_key: orNull(values.api_key),
        reasoning: !!provider.thinking && values.reasoning,
      });
      if (!result.ok) return fail(result.error);
      toast.success("Model added. Test it, then choose it for an agent.");
    }
    router.refresh();
    onDone();
  }

  const keyLabel = provider.key === "required" ? "API key" : "API key (optional)";

  return (
    <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4">
      <FormField id="model-provider" label="Provider">
        <Controller
          control={control}
          name="provider"
          render={({ field }) => (
            <Select value={field.value} onValueChange={field.onChange} disabled={!!model}>
              <SelectTrigger id="model-provider" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PROVIDERS.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
      </FormField>

      <FormField
        id="model-name"
        label="Model name"
        error={error("model_name")}
        description="As the provider names it, e.g. qwen3.5:4b, claude-sonnet-5-5 or deepseek-flash."
      >
        <Input id="model-name" maxLength={200} aria-invalid={!!error("model_name")} {...register("model_name")} />
      </FormField>

      <FormField id="model-label" label="Name to show" error={error("label")}>
        <Input id="model-label" maxLength={80} placeholder="e.g. Claude Sonnet" aria-invalid={!!error("label")} {...register("label")} />
      </FormField>

      {provider.address !== "none" && (
        <FormField
          id="model-address"
          label={provider.address === "required" ? "Server address" : "Server address (optional)"}
          error={error("base_url")}
          description={provider.value === "ollama" ? "Only if Ollama is not on this computer." : "e.g. http://localhost:1234/v1"}
        >
          <Input id="model-address" maxLength={300} aria-invalid={!!error("base_url")} {...register("base_url")} />
        </FormField>
      )}

      {provider.key !== "none" && (
        <FormField
          id="model-key"
          label={model?.has_api_key ? "New API key" : keyLabel}
          error={error("api_key")}
          description={
            model?.has_api_key ? "Leave empty to keep the saved key." : (provider.keyHint ?? "Saved encrypted and never shown again.")
          }
        >
          <Input
            id="model-key"
            type="password"
            autoComplete="off"
            disabled={removeKey}
            placeholder={model?.has_api_key ? "••••••••  (saved)" : undefined}
            aria-invalid={!!error("api_key")}
            {...register("api_key")}
          />
          {model?.has_api_key && (
            <Controller
              control={control}
              name="remove_key"
              render={({ field }) => (
                <Label className="flex items-center gap-2 text-xs font-normal text-muted-foreground">
                  <Checkbox checked={field.value} onCheckedChange={(checked) => field.onChange(checked === true)} />
                  Remove the saved key{provider.keyHint ? " (use the one in .env)" : ""}
                </Label>
              )}
            />
          )}
        </FormField>
      )}

      {model && (
        <FormField
          id="model-temperature"
          label="Temperature"
          error={error("temperature")}
          description="0 is the most predictable, which suits agents best. Up to 2."
        >
          <Input
            id="model-temperature"
            type="number"
            inputMode="decimal"
            min={0}
            max={2}
            step={0.1}
            className="w-28 font-mono"
            aria-invalid={!!error("temperature")}
            {...register("temperature", { valueAsNumber: true })}
          />
        </FormField>
      )}

      {provider.thinking && (
        <Controller
          control={control}
          name="reasoning"
          render={({ field }) => (
            <Label className="flex items-center justify-between gap-3 rounded-md border p-3 font-normal">
              <span>
                {provider.thinking?.label}
                <span className="block text-xs text-muted-foreground">{provider.thinking?.hint}</span>
              </span>
              <Switch checked={field.value} onCheckedChange={field.onChange} />
            </Label>
          )}
        />
      )}

      {provider.key !== "none" && (
        <p className="flex items-start gap-2 rounded-md border bg-muted/50 p-2.5 text-[11px] text-muted-foreground">
          <ShieldCheckIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
          Saving a key needs JUNE_TOKEN_KEY to be set for the backend (see .env.example).
        </p>
      )}

      <DialogFooter>
        <DialogClose asChild>
          <Button type="button" variant="outline" disabled={formState.isSubmitting}>
            Cancel
          </Button>
        </DialogClose>
        <Button type="submit" disabled={formState.isSubmitting}>
          {formState.isSubmitting && <Spinner data-icon="inline-start" />}
          {model ? "Save changes" : "Add model"}
        </Button>
      </DialogFooter>
    </form>
  );
}
