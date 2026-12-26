import type { Sql } from "postgres";
import { statelessClient } from "@/platform/auth";
import { withTransaction } from "@/platform/db";
import type { Lang } from "../contracts";
import { isDeadLink, mapProviderError } from "./provider-errors";
import { run } from "./run";

/**
 * The service would send a link to an unconfirmed account too, so check the account first.
 * The address is only a label that tells the template which language to use. It is on the
 * allow list in `supabase/config.toml`.
 */
export async function sendResetLink(email: string, lang: Lang) {
  const { error } = await statelessClient().auth.resetPasswordForEmail(email, {
    redirectTo: `https://language.invalid/${lang}`,
  });
  if (error) throw mapProviderError(error);
}

/**
 * The address of the account a link belongs to, or null. Reading it does not use the link
 * up. The hour is checked here because the service has one longer limit for every email.
 */
export async function findResetAddress(tokenHash: string): Promise<string | null> {
  const [row] = await run((sql) => validLink(sql, tokenHash));
  return row?.email ?? null;
}

const validLink = (sql: Sql, tokenHash: string) => sql`
  select email from auth.users
  where recovery_token = ${tokenHash} and email_confirmed_at is not null
    and recovery_sent_at > clock_timestamp() - interval '1 hour'`;

/** Tries to sign in, without cookies, and ends the session that opens. */
export async function isCurrentPassword(email: string, password: string): Promise<boolean> {
  const { auth } = statelessClient();
  const { data, error } = await auth.signInWithPassword({ email, password });
  if (error) {
    if (error.code === "invalid_credentials") return false;
    throw mapProviderError(error);
  }
  await auth.admin.signOut(data.session.access_token, "local").catch(() => {});
  return true;
}

/**
 * Uses the link up and saves the password. The database ends our sessions of the account in
 * the same transaction. The session that the link opens never leaves this file.
 *
 * One at a time per link: the service lets two requests at the same moment both use it.
 */
export async function savePassword(tokenHash: string, password: string): Promise<boolean> {
  return withTransaction(async (tx) => {
    await tx`select pg_advisory_xact_lock(hashtextextended(${`reset ${tokenHash}`}, 0))`;
    const [link] = await validLink(tx, tokenHash);
    return link ? applyPassword(tokenHash, password) : false;
  });
}

async function applyPassword(tokenHash: string, password: string): Promise<boolean> {
  const { auth } = statelessClient();
  const { data, error } = await auth.verifyOtp({ type: "recovery", token_hash: tokenHash });
  if (error) {
    if (isDeadLink(error)) return false;
    throw mapProviderError(error);
  }
  try {
    const saved = await auth.updateUser({ password });
    if (saved.error) throw mapProviderError(saved.error);
  } finally {
    // Best effort: these sessions already mean nothing to us.
    if (data.session) await auth.admin.signOut(data.session.access_token, "global").catch(() => {});
  }
  return true;
}
