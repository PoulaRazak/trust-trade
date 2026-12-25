import { withUserTransaction } from "@/platform/db";
import type { OwnAccount } from "../contracts";
import { run } from "./run";

/** Read as the person, so the row policy applies too. */
export async function readOwnAccount(userId: string): Promise<OwnAccount | null> {
  const [profile] = await withUserTransaction(
    userId,
    (tx) => tx`select display_name, created_at from public.user_profile where user_id = ${userId}`,
  );
  const [account] = await run((sql) => sql`select email from auth.users where id = ${userId}`);
  if (!profile || !account) return null;
  return { displayName: profile.display_name, email: account.email, createdAt: profile.created_at };
}
