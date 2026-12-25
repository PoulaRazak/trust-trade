import "server-only";
import { createServerClient, type SetAllCookies } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { loadServerEnv } from "@/platform/config";
import { isSessionCookie, sessionCookieOptions } from "./session-cookie";

const TIMEOUT_MS = 5000;

/** A stalled sign-in service must not hold a page. */
const fetchWithTimeout: typeof fetch = (input, init) =>
  fetch(input, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) });

type CookieStore = {
  getAll: () => { name: string; value: string }[];
  setAll: SetAllCookies;
};

export function createCookieClient(store: CookieStore) {
  const env = loadServerEnv();
  return createServerClient(env.SUPABASE_URL, env.SUPABASE_PUBLISHABLE_KEY, {
    cookies: store,
    cookieOptions: sessionCookieOptions(),
    global: { fetch: fetchWithTimeout },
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
    global: { fetch: fetchWithTimeout },
  });
}

/** Server Actions only. */
export async function clearSessionCookie() {
  const store = await cookies();
  for (const cookie of store.getAll().filter(isSessionCookie)) store.delete(cookie.name);
}
