import "server-only";
import { combineChunks, stringFromBase64URL } from "@supabase/ssr";
import { loadServerEnv } from "@/platform/config";

const NAME = "tt-session";
const ENCODED = "base64-";

type Cookie = { name: string; value: string };

/** A long session is split over `tt-session.0`, `tt-session.1` and so on. */
export const isSessionCookie = ({ name }: { name: string }) =>
  name === NAME || name.startsWith(`${NAME}.`);

/** contracts/pages.md, "Session cookie". Page scripts can never read it. */
export const sessionCookieOptions = () => ({
  name: NAME,
  path: "/",
  httpOnly: true,
  sameSite: "lax" as const,
  secure: loadServerEnv().APP_ENV !== "local",
  // The 30-day rule is checked on the server; this only has to last longer.
  maxAge: 60 * 60 * 24 * 60,
});

/** Read without checking it: verify before trusting anything inside. */
export async function readAccessToken(cookies: Cookie[]): Promise<string | null> {
  try {
    const value = await combineChunks(NAME, (name) => cookies.find((c) => c.name === name)?.value);
    if (!value) return null;
    const json = value.startsWith(ENCODED) ? stringFromBase64URL(value.slice(ENCODED.length)) : value;
    const token = JSON.parse(json)?.access_token;
    return typeof token === "string" ? token : null;
  } catch {
    return null;
  }
}

/** What a token says, without checking its signature. Null when it is not a token. */
export function readUnverified(token: string): Record<string, unknown> | null {
  try {
    return JSON.parse(stringFromBase64URL(token.split(".")[1]));
  } catch {
    return null;
  }
}

/** Seconds until the token expires, or null when it is not a token. */
export function secondsLeft(token: string): number | null {
  const exp = readUnverified(token)?.exp;
  return typeof exp === "number" ? exp - Date.now() / 1000 : null;
}
