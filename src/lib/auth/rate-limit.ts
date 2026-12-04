import "server-only";

// Slows down password guessing: at most MAX_FAILURES wrong passwords per address per WINDOW, and every wrong one
// waits a little longer before answering. Kept in memory, which is enough for one server; several servers would
// need a shared store (e.g. Redis).

const MAX_FAILURES = 5;
const WINDOW_MS = 15 * 60 * 1000;
const MAX_ENTRIES = 10_000;

type Entry = { failures: number; since: number };

const failures = new Map<string, Entry>();

function current(key: string, now: number): Entry | undefined {
  const entry = failures.get(key);
  if (entry && now - entry.since > WINDOW_MS) {
    failures.delete(key);
    return undefined;
  }
  return entry;
}

/** Minutes until `key` may try again, or 0 if it may try now. */
export function lockedFor(key: string, now = Date.now()): number {
  const entry = current(key, now);
  if (!entry || entry.failures < MAX_FAILURES) return 0;
  return Math.ceil((entry.since + WINDOW_MS - now) / 60_000);
}

/** Records a wrong password and waits a moment, longer with each failure. */
export async function recordFailure(key: string, now = Date.now()): Promise<void> {
  if (failures.size >= MAX_ENTRIES) failures.clear(); // never grows without bound
  const entry = current(key, now) ?? { failures: 0, since: now };
  entry.failures += 1;
  failures.set(key, entry);
  await new Promise((resolve) => setTimeout(resolve, Math.min(250 * 2 ** entry.failures, 4000)));
}

export function recordSuccess(key: string): void {
  failures.delete(key);
}
