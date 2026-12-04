"use client";

import { type QueryKey, useMutation, useQueryClient } from "@tanstack/react-query";
import type { FieldValues, Path, UseFormSetError } from "react-hook-form";
import { toast } from "sonner";

import { ActionError, type ActionResult, errorMessage, unwrap } from "@/lib/api";

export type MutationConfig<TData, TVars> = {
  action: (vars: TVars) => Promise<ActionResult<TData>>;
  invalidate: QueryKey[];
  /** The toast on success; leave it out for changes the UI already shows (e.g. pinning). */
  success?: string | ((data: TData, vars: TVars) => string);
};

/** Runs a server action, toasts the outcome and refreshes every query the write affects. */
export function useActionMutation<TData, TVars>({ action, invalidate, success }: MutationConfig<TData, TVars>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (vars: TVars) => unwrap(await action(vars)),
    onSuccess: async (data, vars) => {
      if (success) toast.success(typeof success === "function" ? success(data, vars) : success);
      await Promise.all(invalidate.map((queryKey) => queryClient.invalidateQueries({ queryKey })));
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
}

/** Show backend field errors next to the matching form inputs. Unknown fields are ignored. */
export function applyFieldErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  fields: readonly Path<T>[],
) {
  if (!(error instanceof ActionError)) return;
  for (const issue of error.fields) {
    const field = fields.find((name) => name === issue.field);
    if (field) setError(field, { type: "server", message: issue.message });
  }
}

export type Patch<T> = { id: string; data: T };
