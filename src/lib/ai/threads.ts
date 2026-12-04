/** A saved conversation, as listed by june-backend (`GET /api/v1/threads`). */
export type ThreadSummary = {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
};

// The backend only accepts plain ids, because the id is also the key of the saved conversation.
const THREAD_ID = /^[A-Za-z0-9_-]{1,100}$/;

export function isThreadId(value: unknown): value is string {
  return typeof value === "string" && THREAD_ID.test(value);
}
