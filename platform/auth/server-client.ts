import "server-only";
import { createServerClient, type SetAllCookies } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { loadServerEnv } from "@/platform/config";
import { AppError } from "@/platform/errors";
import { isSessionCookie, sessionCookieOptions } from "./session-cookie";

const TIMEOUT_MS = 5000;

/** A stalled sign-in service must not hold a page. */
const fetchWithTimeout =
  (stop?: AbortSignal): typeof fetch =>
  (input, init) => {
    const timeout = AbortSignal.timeout(TIMEOUT_MS);
    return fetch(input, { ...init, signal: stop ? AbortSignal.any([timeout, stop]) : timeout });
  };

type CookieStore = {
  getAll: () => { name: string; value: string }[];
  setAll: SetAllCookies;
};

/** `stop` ends every request of this client. */
export function createCookieClient(store: CookieStore, stop?: AbortSignal) {
  const env = loadServerEnv();
  return createServerClient(env.SUPABASE_URL, env.SUPABASE_PUBLISHABLE_KEY, {
    cookies: store,
    cookieOptions: sessionCookieOptions(),
    global: { fetch: fetchWithTimeout(stop) },
  });
}

/** Signs a person in by writing the session cookie. Server Actions only. */
export async function sessionClient() {
  const store = await cookies();
  return createCookieClient({
    getAll: () => store.getAll(),
    setAll: (items) => items.forEach(({ name, value, options }) => store.set(name, value, options)),
  });
}

/** Never reads or writes a cookie. */
export function statelessClient() {
  const env = loadServerEnv();
  return createClient(env.SUPABASE_URL, env.SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { fetch: fetchWithTimeout() },
  });
}

/** Throws when the service can't answer. */
export async function checkSignInService() {
  const env = loadServerEnv();
  const response = await fetchWithTimeout()(`${env.SUPABASE_URL}/auth/v1/health`, {
    headers: { apikey: env.SUPABASE_PUBLISHABLE_KEY },
    cache: "no-store",
  }).catch(() => null);
  if (!response?.ok) throw new AppError("temporarily_unavailable");
}

/** Server Actions only. */
export async function clearSessionCookie() {
  const store = await cookies();
  for (const cookie of store.getAll().filter(isSessionCookie)) store.delete(cookie.name);
}
