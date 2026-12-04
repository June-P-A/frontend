import { timingSafeEqual } from "node:crypto";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";

import { backendFetch, toResult } from "@/lib/api/api.server";

import { GOOGLE_STATE_COOKIE, GOOGLE_STATE_PATH } from "@/lib/calendar/oauth";

const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

/** Where Google sends the user back. Finishes connecting only for the browser that started it. */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const code = params.get("code");
  const state = params.get("state");
  const jar = await cookies();
  const expected = jar.get(GOOGLE_STATE_COOKIE)?.value;
  jar.delete({ name: GOOGLE_STATE_COOKIE, path: GOOGLE_STATE_PATH });

  if (params.get("error") || !code || !state || !expected || !same(state, expected)) {
    redirect("/settings/connections?google=failed");
  }
  const finished = await toResult(() =>
    backendFetch<void>("/integrations/google/finish", { method: "POST", body: { code, state } }),
  );
  redirect(`/settings/connections?google=${finished.ok ? "connected" : "failed"}`);
}
