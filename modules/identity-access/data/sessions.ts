import {
  clearSessionCookie,
  readSession,
  readSessionToEnd,
  sessionClient,
  statelessClient,
  verifyToken,
} from "@/platform/auth";
import type { CurrentUser } from "../contracts";
import { mapProviderError } from "./provider-errors";
import { run } from "./run";

/** Checks the password and, when it is right, opens a session in this browser. */
export async function openSession(
  email: string,
  password: string,
): Promise<"opened" | "wrong" | "unconfirmed"> {
  const client = await sessionClient();
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error) {
    if (error.code === "invalid_credentials") return "wrong";
    // Supabase says this only after the right password.
    if (error.code === "email_not_confirmed") return "unconfirmed";
    throw mapProviderError(error);
  }
  try {
    const session = await verifyToken(data.session.access_token);
    if (!session) throw mapProviderError(undefined);
    await run(
      (sql) => sql`
        insert into internal.session_activity (session_id, user_id)
        values (${session.sessionId}, ${session.userId})`,
    );
  } catch (failure) {
    await clearSessionCookie();
    throw failure;
  }
  return "opened";
}

/**
 * Ends the session in our own table, which decides who is signed in. If that fails, the
 * cookie stays, so the person can try again instead of leaving a session open.
 */
export async function closeSession() {
  const session = await readSessionToEnd();
  if (session) {
    await run(
      (sql) => sql`
        delete from internal.session_activity
        where session_id = ${session.sessionId} and user_id = ${session.userId}`,
    );
    // Best effort: the session is already over for us.
    await statelessClient()
      .auth.admin.signOut(session.accessToken, "local")
      .catch(() => {});
  }
  await clearSessionCookie();
}

/** The person behind this request, or null. No session cookie means no connection. */
export async function readCurrentUser(): Promise<CurrentUser | null> {
  const session = await readSession();
  if (!session) return null;
  const [row] = await run(
    (sql) => sql`
      select profile.role, activity.last_seen_at < now() - interval '1 hour' as stale
      from internal.session_activity activity
      join public.user_profile profile using (user_id)
      where activity.session_id = ${session.sessionId} and activity.user_id = ${session.userId}
        and activity.last_seen_at > now() - interval '30 days'`,
  );
  if (!row) return null;
  if (row.stale) {
    await run(
      (sql) => sql`
        update internal.session_activity set last_seen_at = now()
        where session_id = ${session.sessionId}`,
    );
  }
  return { id: session.userId, role: row.role };
}
