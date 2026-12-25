import "server-only";
import type { NextRequest, NextResponse } from "next/server";
import { createCookieClient } from "./server-client";
import { isSessionCookie, readAccessToken, secondsLeft } from "./session-cookie";

/** The library itself refreshes a token with less than this left. */
const MARGIN_SECONDS = 90;
const GIVE_UP_MS = 5000;

/**
 * Renews an expired token before any page runs, because pages can't write cookies.
 * Updates the request, so the page sees the new session, and returns what to add to the
 * response. This is not an access check.
 */
export async function refreshSession(
  request: NextRequest,
): Promise<(response: NextResponse) => void> {
  const nothing = () => {};
  if (!request.cookies.getAll().some(isSessionCookie)) return nothing;
  const token = await readAccessToken(request.cookies.getAll());
  if (token && (secondsLeft(token) ?? 0) > MARGIN_SECONDS) return nothing;

  const changes: ((response: NextResponse) => void)[] = [];
  let open = true;
  // Without this, a late renewal would succeed after its cookies can no longer be sent.
  const stop = new AbortController();
  const client = createCookieClient({
    getAll: () => request.cookies.getAll(),
    setAll: (items, headers) => {
      if (!open) return;
      for (const { name, value, options } of items) {
        if (value) request.cookies.set(name, value);
        else request.cookies.delete(name);
        changes.push((response) => response.cookies.set(name, value, options));
      }
      // Keeps every shared cache from storing one person's cookie.
      changes.push((response) => {
        for (const [name, value] of Object.entries(headers)) response.headers.set(name, value);
      });
    },
  }, stop.signal);

  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    // During an outage the library keeps retrying and leaves the cookie alone.
    await Promise.race([
      client.auth.getSession(),
      new Promise((resolve) => (timer = setTimeout(resolve, GIVE_UP_MS))),
    ]);
  } catch {
    // The page decides what to show; the cookie is kept.
  } finally {
    clearTimeout(timer);
    open = false;
    stop.abort();
  }
  return (response) => changes.forEach((change) => change(response));
}
