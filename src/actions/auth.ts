"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { checkPassword, createSession, deleteSession, lockedFor, recordAttempt, recordFailure, recordSuccess } from "@/lib/auth";

export type LoginState = { error: string } | null;

const BASE = "https://june.invalid"; // only used to parse `next`, never fetched

/** Only paths on this site, so a crafted link can't send the user elsewhere after logging in. */
function safeNext(next: unknown): string {
  // Control characters and backslashes are dropped or turned into "/" by URL parsers, e.g. "/\t/evil.com".
  if (typeof next !== "string" || !next.startsWith("/") || /[\u0000-\u001f\u007f\\]/.test(next)) return "/";
  try {
    const url = new URL(next, BASE);
    return url.origin === BASE ? url.pathname + url.search + url.hash : "/";
  } catch {
    return "/";
  }
}

/** The caller's address as the proxy in front of the app saw it. The first X-Forwarded-For entry is whatever the
 *  client wrote, so the last one (added by the proxy) is used. */
async function clientKey(): Promise<string> {
  const all = await headers();
  const forwarded = all.get("x-forwarded-for")?.split(",").at(-1)?.trim();
  return all.get("x-real-ip")?.trim() || forwarded || "local";
}

// One password check at a time, so a burst of requests is answered one by one, not all at once.
let queue: Promise<unknown> = Promise.resolve();
function oneAtATime<T>(task: () => Promise<T>): Promise<T> {
  const run = queue.then(task, task);
  queue = run.catch(() => undefined);
  return run;
}

/** `next` is bound by the form (where to go afterwards); `form` holds the password. */
export async function login(next: string, _: LoginState, form: FormData): Promise<LoginState> {
  const key = await clientKey();
  const right = await oneAtATime(async () => {
    const wait = lockedFor(key);
    if (wait > 0) return wait;
    recordAttempt(key);
    const password = form.get("password");
    if (typeof password !== "string" || !password || password.length > 512 || !(await checkPassword(password))) {
      await recordFailure(key);
      return false;
    }
    recordSuccess(key);
    return true;
  });
  if (typeof right === "number") {
    return { error: `Too many wrong passwords. Try again in ${right} minute${right === 1 ? "" : "s"}.` };
  }
  if (!right) return { error: "That password isn't right." };
  await createSession();
  redirect(safeNext(next));
}

export async function logout(): Promise<void> {
  await deleteSession();
  redirect("/login");
}
