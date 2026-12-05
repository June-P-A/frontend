import { backendUrl, serviceHeaders } from "@/lib/api/api.server";
import { hasSession } from "@/lib/auth/session";

// The chat's way to the backend: the browser posts here, this checks the login and streams the agent's reply
// back unchanged. The backend itself is never reachable from the browser.

const MAX_BODY = 64 * 1024;
const STREAM_HEADER = "x-vercel-ai-ui-message-stream";

/** The page that sent this is on this site: its Origin names the host the request came to (as server actions check). */
function sameSite(request: Request): boolean {
  const origin = request.headers.get("origin");
  const host = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim() || request.headers.get("host");
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  if (!(await hasSession())) {
    return Response.json({ error: { code: "unauthorized", message: "Log in first.", fields: null } }, { status: 401 });
  }
  // Only this site's own pages may post here (the session cookie alone would also come from a sibling site).
  if (!sameSite(request) || !request.headers.get("content-type")?.startsWith("application/json")) {
    return Response.json({ error: { code: "forbidden", message: "Not allowed.", fields: null } }, { status: 403 });
  }
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY) {
    return Response.json({ error: { code: "too_large", message: "That message is too long.", fields: null } }, { status: 413 });
  }
  const body = await request.text();
  if (body.length > MAX_BODY) {
    return Response.json({ error: { code: "too_large", message: "That message is too long.", fields: null } }, { status: 413 });
  }
  let upstream: Response;
  try {
    upstream = await fetch(backendUrl("/chat/ui-stream"), {
      method: "POST",
      headers: serviceHeaders({ "Content-Type": "application/json" }),
      body,
      cache: "no-store",
      signal: request.signal,
    });
  } catch {
    return Response.json(
      { error: { code: "service_unavailable", message: "June can't be reached right now.", fields: null } },
      { status: 503 },
    );
  }
  const headers = new Headers({ "Content-Type": "text/event-stream", "Cache-Control": "no-cache", "X-Accel-Buffering": "no" });
  const stream = upstream.headers.get(STREAM_HEADER);
  if (stream) headers.set(STREAM_HEADER, stream);
  return new Response(upstream.body, { status: upstream.status, headers });
}
