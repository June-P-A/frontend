import "server-only";

import { jwtVerify, SignJWT } from "jose";
import { cookies } from "next/headers";
import { cache } from "react";

// June has one user, the owner. A session is a signed cookie saying "the owner logged in", valid for a week.
// Changing JUNE_SESSION_SECRET logs everyone out.

export const SESSION_COOKIE = "june_session";
const SESSION_DAYS = 7;
const SUBJECT = "owner";

function secret(): Uint8Array {
  const value = process.env.JUNE_SESSION_SECRET;
  if (!value || value.length < 32) {
    throw new Error("JUNE_SESSION_SECRET must be set to at least 32 characters (see .env.example).");
  }
  return new TextEncoder().encode(value);
}

/** Whether a session cookie's value is one this app signed and still valid. */
export async function isValidSession(token: string | undefined): Promise<boolean> {
  if (!token) return false;
  try {
    const { payload } = await jwtVerify(token, secret(), { algorithms: ["HS256"], subject: SUBJECT });
    return payload.sub === SUBJECT;
  } catch {
    return false;
  }
}

export async function createSession(): Promise<void> {
  const expires = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  const token = await new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(SUBJECT)
    .setIssuedAt()
    .setExpirationTime(expires)
    .sign(secret());
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires,
  });
}

export async function deleteSession(): Promise<void> {
  (await cookies()).delete(SESSION_COOKIE);
}

/** Whether this request is from the logged-in owner. Checked once per request. */
export const hasSession = cache(async (): Promise<boolean> => {
  return isValidSession((await cookies()).get(SESSION_COOKIE)?.value);
});
