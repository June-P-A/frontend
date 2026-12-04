"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { checkPassword, createSession, deleteSession, lockedFor, recordFailure, recordSuccess } from "@/lib/auth";

export type LoginState = { error: string } | null;

/** Only paths on this site, so a crafted link can't send the user elsewhere after logging in. */
function safeNext(next: unknown): string {
  if (typeof next !== "string") return "/";
  return next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : "/";
}

async function clientKey(): Promise<string> {
  const all = await headers();
  return all.get("x-forwarded-for")?.split(",")[0]?.trim() || all.get("x-real-ip") || "local";
}

/** `next` is bound by the form (where to go afterwards); `form` holds the password. */
export async function login(next: string, _: LoginState, form: FormData): Promise<LoginState> {
  const key = await clientKey();
  const wait = lockedFor(key);
  if (wait > 0) return { error: `Too many wrong passwords. Try again in ${wait} minute${wait === 1 ? "" : "s"}.` };

  const password = form.get("password");
  if (typeof password !== "string" || !password || password.length > 512 || !(await checkPassword(password))) {
    await recordFailure(key);
    return { error: "That password isn't right." };
  }
  recordSuccess(key);
  await createSession();
  redirect(safeNext(next));
}

export async function logout(): Promise<void> {
  await deleteSession();
  redirect("/login");
}
