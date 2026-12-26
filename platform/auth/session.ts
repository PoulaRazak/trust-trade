import "server-only";
import { isAuthRetryableFetchError } from "@supabase/supabase-js";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { AppError } from "@/platform/errors";
import { statelessClient } from "./server-client";
import { readAccessToken, readUnverified, secondsLeft } from "./session-cookie";

const isUuid = (value: unknown): value is string =>
  typeof value === "string" && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value);

export type VerifiedSession = { sessionId: string; userId: string; accessToken: string };

/** Checks a token's signature. Never use `getSession()` for this: it does not check. */
export async function verifyToken(accessToken: string): Promise<VerifiedSession | null> {
  const { data, error } = await statelessClient().auth.getClaims(accessToken);
  if (error) {
    if (isAuthRetryableFetchError(error)) throw new AppError("temporarily_unavailable", { cause: error });
    return null;
  }
  const { sub, session_id: sessionId } = data?.claims ?? {};
  return sub && sessionId ? { sessionId, userId: sub, accessToken } : null;
}

/**
 * The session of this request, or null. Makes no connection without a session cookie.
 * The proxy has already refreshed the token, and removes the cookie of a session that
 * ended. So a token that is still expired means the service could not be reached.
 */
export async function readSession(): Promise<VerifiedSession | null> {
  const accessToken = await readAccessToken((await cookies()).getAll());
  if (!accessToken) return null;
  // A prefetch can prerender with cookies, and a prerender must not read the clock.
  await io();
  const left = secondsLeft(accessToken);
  if (left === null) return null;
  if (left <= 0) throw new AppError("temporarily_unavailable");
  return verifyToken(accessToken);
}

/**
 * Only for ending a session, which must work while the service that checks tokens is down.
 * A changed token could at most end a session whose random id its sender already knows.
 */
export async function readSessionToEnd(): Promise<VerifiedSession | null> {
  const accessToken = await readAccessToken((await cookies()).getAll());
  const { sub, session_id: sessionId } = (accessToken && readUnverified(accessToken)) || {};
  if (!accessToken || !isUuid(sub) || !isUuid(sessionId)) return null;
  return { sessionId, userId: sub, accessToken };
}
