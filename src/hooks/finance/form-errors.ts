"use client";

import type { FieldValues, Path, UseFormSetError } from "react-hook-form";

import { ActionError } from "@/lib/finance";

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
