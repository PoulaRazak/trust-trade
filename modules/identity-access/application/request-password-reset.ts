import { logSecurityEvent } from "@/platform/logging";
import { parseInput } from "@/platform/validation";
import type { Context, Lang, ResetRequestResult } from "../contracts";
import { resetRequestInput } from "../contracts/input";
import { checkSignInService, findAccountState } from "../data/accounts";
import { beginAttempt, type Attempt } from "../data/attempts";
import { sendResetLink } from "../data/password-reset";
import { normalizeEmail } from "./normalize-email";
import { sendIfUnconfirmed } from "./resend-confirmation";

/**
 * The same answer, equally fast, for every valid address, so it never tells who has an
 * account or whether a limit was reached (FR-002). `later` runs its task after the answer.
 */
export async function requestPasswordReset(
  input: unknown,
  context: Context,
  later: (task: () => Promise<void>) => void,
): Promise<ResetRequestResult> {
  const parsed = parseInput(resetRequestInput, input);
  if (!parsed.ok) return parsed;
  const email = normalizeEmail(parsed.data.email);

  await checkSignInService();
  const attempts = await countRequest(email, context.source);
  if (attempts) later(() => send(email, context.lang, attempts));
  else logSecurityEvent("auth.rate_limited");
  return { ok: true, data: { status: "check_email" } };
}

/** Null when either limit is reached. A refused request counts for neither. */
async function countRequest(email: string, source: string): Promise<Attempt[] | null> {
  const bySource = await beginAttempt("reset_source", [source]);
  if (!bySource) return null;
  const byAddress = await beginAttempt("reset_address", [email]);
  if (byAddress) return [bySource, byAddress];
  await bySource.undo();
  return null;
}

async function send(email: string, lang: Lang, attempts: Attempt[]) {
  try {
    if ((await findAccountState(email)) === "confirmed") await sendResetLink(email, lang);
    else await sendIfUnconfirmed(email);
  } catch (error) {
    for (const attempt of attempts) await attempt.undo();
    throw error;
  }
}
