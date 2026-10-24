// Shape returned by every finance server action. Errors carry only user-safe text.

export type FieldIssue = { field: string; message: string };

export type ActionFailure = { code: string; message: string; fields: FieldIssue[] | null };

export type ActionResult<T> = { ok: true; data: T } | { ok: false; error: ActionFailure };

export const GENERIC_ERROR_MESSAGE = "We couldn't reach the finance service. Please try again.";

/** Thrown on the client (and in Server Components) when an action fails. */
export class ActionError extends Error {
  readonly code: string;
  readonly fields: FieldIssue[];

  constructor({ code, message, fields }: ActionFailure) {
    super(message);
    this.name = "ActionError";
    this.code = code;
    this.fields = fields ?? [];
  }
}

export function unwrap<T>(result: ActionResult<T>): T {
  if (!result.ok) throw new ActionError(result.error);
  return result.data;
}

/** A safe, user-facing message for anything thrown while talking to the finance service. */
export function errorMessage(error: unknown): string {
  return error instanceof ActionError ? error.message : GENERIC_ERROR_MESSAGE;
}
