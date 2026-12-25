import { statelessClient } from "@/platform/auth";
import type { Lang } from "../contracts";
import { mapProviderError } from "./provider-errors";
import { run } from "./run";

export { checkSignInService } from "@/platform/auth";

export type AccountState = "none" | "unconfirmed" | "expired" | "confirmed";

/** `email` is already normalized; Supabase stores addresses in lower case. */
export async function findAccountState(email: string): Promise<AccountState> {
  const [row] = await run(
    (sql) => sql`
      select email_confirmed_at is not null as confirmed,
        created_at <= now() - interval '7 days' as old
      from auth.users where email = ${email}`,
  );
  if (!row) return "none";
  if (row.confirmed) return "confirmed";
  return row.old ? "expired" : "unconfirmed";
}

/** The same rule as `internal.delete_expired_accounts()`, for one address, right now. */
export async function deleteExpiredAccount(email: string) {
  await run(
    (sql) => sql`
      delete from auth.users where email = ${email}
        and email_confirmed_at is null and created_at <= now() - interval '7 days'`,
  );
}

export async function createAccount(input: {
  email: string;
  password: string;
  displayName: string;
  lang: Lang;
}): Promise<"created" | "exists"> {
  const { error } = await statelessClient().auth.signUp({
    email: input.email,
    password: input.password,
    // Read once by the database trigger and by the email template.
    options: { data: { display_name: input.displayName, language: input.lang } },
  });
  if (!error) return "created";
  if (error.code === "user_already_exists" || error.code === "email_exists") return "exists";
  throw mapProviderError(error);
}

export async function sendConfirmationAgain(email: string) {
  const { error } = await statelessClient().auth.resend({ type: "signup", email });
  if (error) throw mapProviderError(error);
}

/** Confirms the address. Supabase opens a session for it, which is ended at once. */
export async function confirmAddress(tokenHash: string): Promise<boolean> {
  const client = statelessClient();
  const { data, error } = await client.auth.verifyOtp({ type: "email", token_hash: tokenHash });
  if (error) {
    // Expired, used and replaced links look the same.
    if (error.status !== undefined && [400, 403, 404, 422].includes(error.status)) return false;
    throw mapProviderError(error);
  }
  if (data.session) await client.auth.admin.signOut(data.session.access_token, "local");
  return true;
}
