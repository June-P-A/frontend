import "server-only";

import { hasSession } from "@/lib/auth/session";

import { type ActionFailure, type ActionResult, GENERIC_ERROR_MESSAGE } from "./result";

// The backend is only ever called from this server, never from the browser. Every call checks the user's login
// first (this is the one place all data goes through), and carries the service key the backend requires.
const BACKEND_URL = (process.env.BACKEND_URL ?? "http://localhost:8000").replace(/\/$/, "");
const SERVICE_KEY = process.env.JUNE_SERVICE_KEY;
const API_PREFIX = "/api/v1";
const TIMEOUT_MS = 15_000;
const READ_TIMEOUT_MS = 20_000;
const RETRY_DELAY_MS = 500;

type QueryValue = string | number | boolean | null | undefined;

type RequestOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  query?: Record<string, QueryValue>;
  /** For calls that legitimately take long, e.g. testing a model that has to load first. */
  timeoutMs?: number;
};

class BackendError extends Error {
  constructor(readonly failure: ActionFailure) {
    super(failure.message);
  }
}

const UNAUTHORIZED: ActionFailure = {
  code: "unauthorized",
  message: "Your session has ended. Log in again.",
  fields: null,
};

/** Headers every backend call carries. */
export function serviceHeaders(extra?: Record<string, string>): Record<string, string> {
  return { ...(SERVICE_KEY ? { "X-June-Service-Key": SERVICE_KEY } : {}), ...extra };
}

/** Throws unless the request comes from the logged-in owner. */
export async function requireSession(): Promise<void> {
  if (!(await hasSession())) throw new BackendError(UNAUTHORIZED);
}

const unavailable = (): ActionFailure => ({
  code: "service_unavailable",
  message: GENERIC_ERROR_MESSAGE,
  fields: null,
});

/** True if a segment would move up or stay put once the URL is resolved (".", "..", or the same percent-encoded). */
function climbs(path: string): boolean {
  return path.split("/").some((segment) => {
    let decoded: string;
    try {
      decoded = decodeURIComponent(segment);
    } catch {
      return true;
    }
    return decoded === "." || decoded === ".." || decoded.includes("/") || decoded.includes("\\");
  });
}

export function backendUrl(path: string, query?: Record<string, QueryValue>): string {
  // An id such as ".." would otherwise turn "/notes/<id>" into a call to another endpoint.
  if (!path.startsWith("/") || climbs(path.slice(1))) {
    throw new BackendError({ code: "not_found", message: "That item doesn't exist.", fields: null });
  }
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== null && value !== "") params.set(key, String(value));
  }
  const search = params.size ? `?${params}` : "";
  return `${BACKEND_URL}${API_PREFIX}${path}${search}`;
}

/** Turn a non-2xx response into a user-safe failure. 5xx details never leave the server. */
async function toFailure(response: Response): Promise<ActionFailure> {
  if (response.status >= 500) {
    console.error(`[api] backend ${response.status} for ${response.url}`);
    return unavailable();
  }
  try {
    const body = await response.json();
    const error = body?.error;
    if (typeof error?.message === "string") {
      return { code: String(error.code ?? "error"), message: error.message, fields: error.fields ?? null };
    }
  } catch {
    // Fall through to the generic 4xx message below.
  }
  return { code: "request_failed", message: "The request could not be completed.", fields: null };
}

/** Statuses that mean the backend (or Vercel in front of it) wasn't ready, not that the request was wrong. */
const NOT_READY = new Set([502, 503, 504]);

/** The one retry of a read, after a short pause; whatever it gets is final. */
async function sendAgain(
  send: () => Promise<Response>,
  unreachable: (error: unknown) => BackendError,
  what: string,
): Promise<Response> {
  console.warn(`[api] backend not ready for ${what}; trying once more`);
  await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
  try {
    return await send();
  } catch (error) {
    throw unreachable(error);
  }
}

export async function backendFetch<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", body, query } = options;
  // A read waits longer and is tried twice: after a quiet spell the backend has to start first, and by the
  // second try it has. A write is sent once, so nothing is ever recorded twice.
  const reads = method === "GET";
  const timeoutMs = options.timeoutMs ?? (reads ? READ_TIMEOUT_MS : TIMEOUT_MS);
  await requireSession();
  const url = backendUrl(path, query);
  const send = () =>
    fetch(url, {
      method,
      cache: "no-store",
      headers: serviceHeaders(body === undefined ? undefined : { "Content-Type": "application/json" }),
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
    });

  const unreachable = (error: unknown) => {
    console.error(`[api] backend unreachable for ${method} ${path}`, error);
    return new BackendError(unavailable());
  };

  let response: Response | null = null;
  try {
    response = await send();
  } catch (error) {
    if (!reads) throw unreachable(error);
  }
  // Only reads get here without a response, so a write is never sent twice.
  if (response === null || (reads && NOT_READY.has(response.status))) {
    response = await sendAgain(send, unreachable, `${method} ${path}`);
  }

  if (!response.ok) throw new BackendError(await toFailure(response));
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

/** Proxy a file download (e.g. CSV export) from the backend without exposing its URL. */
export async function backendDownload(path: string, query?: Record<string, QueryValue>): Promise<Response> {
  if (!(await hasSession())) return Response.json({ error: UNAUTHORIZED }, { status: 401 });
  let url: string;
  try {
    url = backendUrl(path, query);
  } catch (error) {
    if (error instanceof BackendError) return Response.json({ error: error.failure }, { status: 404 });
    throw error;
  }
  let upstream: Response;
  try {
    upstream = await fetch(url, {
      cache: "no-store",
      headers: serviceHeaders(),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (error) {
    console.error(`[api] backend unreachable for download ${path}`, error);
    return Response.json({ error: unavailable() }, { status: 503 });
  }
  if (!upstream.ok) {
    const failure = await toFailure(upstream);
    return Response.json({ error: failure }, { status: upstream.status >= 500 ? 503 : upstream.status });
  }
  const headers = new Headers({ "Cache-Control": "no-store" });
  for (const name of ["Content-Type", "Content-Disposition"]) {
    const value = upstream.headers.get(name);
    if (value) headers.set(name, value);
  }
  return new Response(upstream.body, { status: 200, headers });
}

/** Run a backend call and report the outcome as an `ActionResult` instead of throwing. */
export async function toResult<T>(call: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    return { ok: true, data: await call() };
  } catch (error) {
    if (error instanceof BackendError) return { ok: false, error: error.failure };
    console.error("[api] unexpected error", error);
    return { ok: false, error: unavailable() };
  }
}
