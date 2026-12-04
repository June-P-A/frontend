"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { PinIcon } from "lucide-react";
import { Controller, useForm, useWatch } from "react-hook-form";

import { FormField, TagInput } from "@/components/molecules";
import {
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Label,
  Spinner,
  Switch,
  Textarea,
} from "@/components/ui";
import { useCreateNote, useUpdateNote } from "@/hooks/notes";
import { applyFieldErrors } from "@/hooks/use-action-mutation";
import {
  NOTE_MAX_CHARS,
  NOTE_MAX_TAGS,
  TAG_MAX_CHARS,
  noteFormSchema,
  type Note,
  type NoteFormValues,
} from "@/lib/notes";

const FIELDS = ["content", "tags", "pinned"] as const;

type NoteFormDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Edit this note; omit to add a new one. */
  note?: Note;
};

export function NoteFormDialog({ open, onOpenChange, note }: Readonly<NoteFormDialogProps>) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{note ? "Edit note" : "New note"}</DialogTitle>
          <DialogDescription>Something June should remember. Ask about it any time in chat.</DialogDescription>
        </DialogHeader>
        {open && <NoteForm note={note} onDone={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  );
}

function NoteForm({ note, onDone }: Readonly<{ note?: Note; onDone: () => void }>) {
  const create = useCreateNote();
  const update = useUpdateNote();
  const saving = create.isPending || update.isPending;
  const form = useForm<NoteFormValues>({
    resolver: zodResolver(noteFormSchema),
    defaultValues: { content: note?.content ?? "", tags: note?.tags ?? [], pinned: note?.pinned ?? false },
  });
  const { control, formState, register } = form;
  const content = useWatch({ control, name: "content" });
  const error = (name: (typeof FIELDS)[number]) => formState.errors[name]?.message;

  function onSubmit(values: NoteFormValues) {
    const callbacks = {
      onSuccess: onDone,
      onError: (failure: unknown) => applyFieldErrors(failure, form.setError, FIELDS),
    };
    if (note) update.mutate({ id: note.id, data: values }, callbacks);
    else create.mutate(values, callbacks);
  }

  return (
    <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4">
      <FormField
        id="note-content"
        label="Note"
        error={error("content")}
        aside={
          <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
            {content.length}/{NOTE_MAX_CHARS}
          </span>
        }
      >
        <Textarea
          id="note-content"
          rows={6}
          maxLength={NOTE_MAX_CHARS}
          placeholder="e.g. My gym locker code is 4821"
          aria-invalid={!!error("content")}
          autoFocus
          {...register("content")}
        />
      </FormField>

      <FormField id="note-tags" label="Tags" error={error("tags")} description="Press Enter or a comma after each tag.">
        <Controller
          control={control}
          name="tags"
          render={({ field }) => (
            <TagInput
              id="note-tags"
              value={field.value}
              onChange={field.onChange}
              max={NOTE_MAX_TAGS}
              maxLength={TAG_MAX_CHARS}
              placeholder="health, home, work…"
              invalid={!!error("tags")}
            />
          )}
        />
      </FormField>

      <Controller
        control={control}
        name="pinned"
        render={({ field }) => (
          <Label className="flex items-center justify-between gap-3 rounded-md border bg-muted/50 p-3 font-normal">
            <span className="flex items-start gap-2.5">
              <PinIcon className="mt-0.5 size-4 text-muted-foreground" aria-hidden />
              <span>
                Pin this note
                <span className="block text-xs text-muted-foreground">June keeps pinned notes in mind in every chat.</span>
              </span>
            </span>
            <Switch checked={field.value} onCheckedChange={field.onChange} />
          </Label>
        )}
      />

      <DialogFooter>
        <DialogClose asChild>
          <Button type="button" variant="outline" disabled={saving}>
            Cancel
          </Button>
        </DialogClose>
        <Button type="submit" disabled={saving}>
          {saving && <Spinner data-icon="inline-start" />}
          {note ? "Save changes" : "Save note"}
        </Button>
      </DialogFooter>
    </form>
  );
}
