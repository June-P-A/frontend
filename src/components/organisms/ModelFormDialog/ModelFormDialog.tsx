"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ShieldCheckIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";

import { createModel } from "@/actions/models";
import { FormField } from "@/components/molecules";
import {
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Spinner,
  Switch,
} from "@/components/ui";
import { modelFormSchema, PROVIDERS, type ModelFormValues } from "@/lib/ai";
import { orNull } from "@/lib/finance";

const FIELDS = ["label", "model_name", "base_url", "api_key"] as const;

type ModelFormDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function ModelFormDialog({ open, onOpenChange }: ModelFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add a model</DialogTitle>
          <DialogDescription>
            Local models run on this computer. Hosted ones send your messages to the provider.
          </DialogDescription>
        </DialogHeader>
        {open && <ModelForm onDone={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  );
}

function ModelForm({ onDone }: { onDone: () => void }) {
  const router = useRouter();
  const form = useForm<ModelFormValues>({
    resolver: zodResolver(modelFormSchema),
    defaultValues: { provider: "ollama", label: "", model_name: "", base_url: "", api_key: "", reasoning: false },
  });
  const { control, formState, register, setError } = form;
  const chosenProvider = useWatch({ control, name: "provider" });
  const provider = PROVIDERS.find((item) => item.value === chosenProvider) ?? PROVIDERS[0];
  const error = (name: keyof ModelFormValues) => formState.errors[name]?.message;

  async function onSubmit(values: ModelFormValues) {
    const result = await createModel({
      label: values.label,
      provider: values.provider,
      model_name: values.model_name,
      base_url: orNull(values.base_url),
      api_key: orNull(values.api_key),
      reasoning: !!PROVIDERS.find((item) => item.value === values.provider)?.thinking && values.reasoning,
    });
    if (!result.ok) {
      for (const issue of result.error.fields ?? []) {
        const field = FIELDS.find((name) => name === issue.field);
        if (field) setError(field, { type: "server", message: issue.message });
      }
      toast.error(result.error.message);
      return;
    }
    toast.success("Model added. Test it, then choose it for an agent.");
    router.refresh();
    onDone();
  }

  return (
    <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4">
      <FormField id="model-provider" label="Provider">
        <Controller
          control={control}
          name="provider"
          render={({ field }) => (
            <Select value={field.value} onValueChange={field.onChange}>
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

      <FormField id="model-name" label="Model name" error={error("model_name")} description="As the provider names it, e.g. qwen3.5:4b, claude-sonnet-5-5 or deepseek-flash.">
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
          label={provider.key === "required" ? "API key" : "API key (optional)"}
          error={error("api_key")}
          description={provider.keyHint ?? "Saved encrypted and never shown again."}
        >
          <Input
            id="model-key"
            type="password"
            autoComplete="off"
            aria-invalid={!!error("api_key")}
            {...register("api_key")}
          />
        </FormField>
      )}

      {provider.thinking && (
        <Controller
          control={control}
          name="reasoning"
          render={({ field }) => (
            <label className="flex items-center justify-between gap-3 text-sm">
              <span>
                {provider.thinking?.label}
                <span className="block text-xs text-muted-foreground">{provider.thinking?.hint}</span>
              </span>
              <Switch checked={field.value} onCheckedChange={field.onChange} />
            </label>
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
          Add model
        </Button>
      </DialogFooter>
    </form>
  );
}
