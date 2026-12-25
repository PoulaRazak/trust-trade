import "server-only";
import { isAuthRetryableFetchError } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { AppError } from "@/platform/errors";
import { statelessClient } from "./server-client";
import { readAccessToken, secondsLeft } from "./session-cookie";

export type VerifiedSession = { sessionId: string; userId: string; accessToken: string };

/** Checks a token's signature. Never use `getSession()` for this: it does not check. */
export async function verifyToken(
  accessToken: string,
  { allowExpired = false } = {},
): Promise<VerifiedSession | null> {
  const { data, error } = await statelessClient().auth.getClaims(accessToken, { allowExpired });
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
export async function readSession(options?: { allowExpired?: boolean }): Promise<VerifiedSession | null> {
  const accessToken = await readAccessToken((await cookies()).getAll());
  if (!accessToken) return null;
  const left = secondsLeft(accessToken);
  if (left === null) return null;
  if (left <= 0 && !options?.allowExpired) throw new AppError("temporarily_unavailable");
  return verifyToken(accessToken, options);
}
