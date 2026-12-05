import { jwtVerify } from "jose";
import { type NextRequest, NextResponse } from "next/server";

// A quick first check on every request: without a valid session cookie, pages go to /login and API routes get
// 401. It is not the only check: every server action and route handler checks the session again where the data
// is read (see `lib/api/api.server.ts`), as the Next.js authentication guide asks.

const SESSION_COOKIE = "june_session";

async function loggedIn(request: NextRequest): Promise<boolean> {
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const secret = process.env.JUNE_SESSION_SECRET;
  if (!token || !secret) return false;
  try {
    await jwtVerify(token, new TextEncoder().encode(secret), { algorithms: ["HS256"], subject: "owner" });
    return true;
  } catch {
    return false;
  }
}

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (pathname === "/privacy") return NextResponse.next(); // public: Google links to it from the consent screen
  const isLogin = pathname === "/login";
  const ok = await loggedIn(request);

  if (isLogin) {
    return ok ? NextResponse.redirect(new URL("/", request.url)) : NextResponse.next();
  }
  if (ok) return NextResponse.next();
  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: { code: "unauthorized", message: "Log in first.", fields: null } }, { status: 401 });
  }
  const login = new URL("/login", request.url);
  if (pathname !== "/") login.searchParams.set("next", pathname + search);
  return NextResponse.redirect(login);
}

export const config = {
  // Everything except Next's own files and static assets. Files by extension are skipped only outside /api, so
  // no route handler can be reached without this check just because its path ends in ".json".
  matcher: ["/((?!_next/static|_next/image|favicon.ico|animations/|(?!api/).*\\.(?:png|jpg|svg|ico|lottie|json)$).*)"],
};
