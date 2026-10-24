"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";

import { FormField } from "@/components/molecules";
import {
  Button,
  Checkbox,
  Dialog,
  DialogContent,
  DialogDescription,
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
} from "@/components/ui";
import { applyFieldErrors, useCreateCategory, useUpdateCategory } from "@/hooks/finance";
import { categoryFormSchema, orNull, type Category, type CategoryFormValues } from "@/lib/finance";

const FIELDS = ["name", "category_type", "description", "is_active"] as const;
const EMPTY: CategoryFormValues = { name: "", category_type: "expense", description: "", is_active: true };

type CategoryFormProps = {
  /** Edit this category; omit to add a new one. */
  category?: Category;
  onDone?: () => void;
};

export function CategoryForm({ category, onDone }: CategoryFormProps) {
  const create = useCreateCategory();
  const update = useUpdateCategory();
  const saving = create.isPending || update.isPending;
  const form = useForm<CategoryFormValues>({
    resolver: zodResolver(categoryFormSchema),
    defaultValues: category
      ? {
          name: category.name,
          category_type: category.category_type,
          description: category.description ?? "",
          is_active: category.is_active,
        }
      : EMPTY,
  });
  const { control, formState, register } = form;
  const error = (name: (typeof FIELDS)[number]) => formState.errors[name]?.message;
  const idPrefix = category ? `category-${category.id}` : "category-new";

  function onSubmit(values: CategoryFormValues) {
    const details = { name: values.name, description: orNull(values.description), is_active: values.is_active };
    const onError = (failure: unknown) => applyFieldErrors(failure, form.setError, FIELDS);
    if (category) {
      update.mutate({ id: category.id, data: details }, { onSuccess: onDone, onError });
    } else {
      create.mutate(
        { ...details, category_type: values.category_type },
        {
          onSuccess: () => {
            form.reset({ ...EMPTY, category_type: values.category_type });
            onDone?.();
          },
          onError,
        },
      );
    }
  }

  return (
    <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-3">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
        <FormField id={`${idPrefix}-name`} label="Name" error={error("name")} className="sm:col-span-7">
          <Input
            id={`${idPrefix}-name`}
            maxLength={80}
            placeholder="e.g. Groceries"
            aria-invalid={!!error("name")}
            {...register("name")}
          />
        </FormField>
        <FormField
          id={`${idPrefix}-type`}
          label="Type"
          error={error("category_type")}
          className="sm:col-span-5"
        >
          <Controller
            control={control}
            name="category_type"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange} disabled={Boolean(category)}>
                <SelectTrigger id={`${idPrefix}-type`} className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="expense">Expense</SelectItem>
                  <SelectItem value="income">Income</SelectItem>
                </SelectContent>
              </Select>
            )}
          />
        </FormField>
      </div>
      <FormField id={`${idPrefix}-description`} label="Description" error={error("description")}>
        <Input
          id={`${idPrefix}-description`}
          maxLength={500}
          placeholder="Optional notes"
          {...register("description")}
        />
      </FormField>
      <div className="flex items-center justify-between gap-2">
        <Controller
          control={control}
          name="is_active"
          render={({ field }) => (
            <Label className="flex items-center gap-2 font-normal">
              <Checkbox checked={field.value} onCheckedChange={(checked) => field.onChange(checked === true)} />
              Active
            </Label>
          )}
        />
        <Button type="submit" size="sm" disabled={saving}>
          {saving && <Spinner data-icon="inline-start" />}
          {category ? "Save changes" : "Add category"}
        </Button>
      </div>
    </form>
  );
}

type CategoryEditDialogProps = {
  category: Category | null;
  onOpenChange: (open: boolean) => void;
};

export function CategoryEditDialog({ category, onOpenChange }: CategoryEditDialogProps) {
  return (
    <Dialog open={category !== null} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit category</DialogTitle>
          <DialogDescription>The type can&apos;t be changed because transactions depend on it.</DialogDescription>
        </DialogHeader>
        {category && <CategoryForm category={category} onDone={() => onOpenChange(false)} />}
      </DialogContent>
    </Dialog>
  );
}
