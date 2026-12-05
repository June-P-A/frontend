import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";

import { backendFetch, toResult } from "@/lib/api/api.server";

import { GOOGLE_STATE_COOKIE, GOOGLE_STATE_PATH } from "@/lib/calendar/oauth";

const GOOGLE_SIGN_IN = "https://accounts.google.com/";

/** Starts connecting Google Calendar: remembers this browser's login attempt, then goes to Google. */
export async function GET() {
  await connection(); // per request, never prerendered
  const start = await toResult(() => backendFetch<{ url: string; state: string }>("/integrations/google/connect", { method: "POST" }));
  if (!start.ok) redirect(`/settings/connections?google=${start.error.code === "unauthorized" ? "login" : "failed"}`);
  // Only ever on to Google's own sign-in page.
  if (!start.data.url.startsWith(GOOGLE_SIGN_IN)) redirect("/settings/connections?google=failed");
  // Only the browser that started can finish: the callback must bring back the same state.
  (await cookies()).set(GOOGLE_STATE_COOKIE, start.data.state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax", // sent along when Google redirects back here
    path: GOOGLE_STATE_PATH,
    maxAge: 10 * 60,
  });
  redirect(start.data.url);
}
