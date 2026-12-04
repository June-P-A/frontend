import "server-only";

import { verify } from "@node-rs/argon2";

const ENCODED = "b64:";

/** The stored hash. `npm run hash-password` prints it base64-encoded, because env files and shells treat the
 *  `$` signs in an Argon2 hash as variables. A raw `$argon2id$…` hash is accepted too. */
function storedHash(): string {
  const value = process.env.JUNE_OWNER_PASSWORD_HASH?.trim();
  if (!value) throw new Error("JUNE_OWNER_PASSWORD_HASH is not set. Run `npm run hash-password` and put it in .env.local.");
  return value.startsWith(ENCODED) ? Buffer.from(value.slice(ENCODED.length), "base64url").toString("utf8") : value;
}

/** Checks `password` against the Argon2id hash in JUNE_OWNER_PASSWORD_HASH. */
export async function checkPassword(password: string): Promise<boolean> {
  const hash = storedHash();
  try {
    return await verify(hash, password);
  } catch {
    return false;
  }
}
