import "server-only";

// Slows down password guessing. Two limits: MAX_FAILURES wrong passwords per address per WINDOW, and, since June has
// a single owner, MAX_GLOBAL_FAILURES from everyone together, so changing addresses (or faking them) gains nothing.
// An attempt is counted before the password is checked, so many requests sent at once can't all slip past the
// limit. Kept in memory, which is enough for one server; several servers would need a shared store (e.g. Redis).

const MAX_FAILURES = 5;
const MAX_GLOBAL_FAILURES = 20;
const WINDOW_MS = 15 * 60 * 1000;
const MAX_ENTRIES = 10_000;
const GLOBAL = "\u0000all";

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

function minutesLeft(entry: Entry | undefined, limit: number, now: number): number {
  if (!entry || entry.failures < limit) return 0;
  return Math.ceil((entry.since + WINDOW_MS - now) / 60_000);
}

/** Minutes until `key` may try again, or 0 if it may try now. */
export function lockedFor(key: string, now = Date.now()): number {
  return Math.max(minutesLeft(current(key, now), MAX_FAILURES, now), minutesLeft(current(GLOBAL, now), MAX_GLOBAL_FAILURES, now));
}

function bump(key: string, now: number): Entry {
  const entry = current(key, now) ?? { failures: 0, since: now };
  entry.failures += 1;
  failures.delete(key); // re-inserted below, so the Map's order stays oldest first
  failures.set(key, entry);
  return entry;
}

/** Counts an attempt before the password is checked; `recordSuccess` takes it back if the password was right. */
export function recordAttempt(key: string, now = Date.now()): void {
  // Never grows without bound: drop the oldest addresses, never the global count.
  for (const old of failures.keys()) {
    if (failures.size < MAX_ENTRIES) break;
    if (old !== GLOBAL) failures.delete(old);
  }
  bump(key, now);
  bump(GLOBAL, now);
}

/** After a wrong password: waits a moment, longer with each failure from this address. */
export async function recordFailure(key: string, now = Date.now()): Promise<void> {
  const count = current(key, now)?.failures ?? 1;
  await new Promise((resolve) => setTimeout(resolve, Math.min(250 * 2 ** count, 4000)));
}

export function recordSuccess(key: string, now = Date.now()): void {
  failures.delete(key);
  const all = current(GLOBAL, now);
  if (all) all.failures = Math.max(0, all.failures - 1);
}
