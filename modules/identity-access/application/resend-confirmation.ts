import { logSecurityEvent } from "@/platform/logging";
import { parseInput } from "@/platform/validation";
import type { ResendResult } from "../contracts";
import { resendInput } from "../contracts/input";
import { checkSignInService, findAccountState, sendConfirmationAgain } from "../data/accounts";
import { beginAttempt } from "../data/attempts";
import { normalizeEmail } from "./normalize-email";

/**
 * The same answer, equally fast, for every valid address, so it never tells who has an
 * account (FR-006, FR-009). `later` runs its task after the answer has been sent.
 */
export async function resendConfirmation(
  input: unknown,
  later: (task: () => Promise<void>) => void,
): Promise<ResendResult> {
  const parsed = parseInput(resendInput, input);
  if (!parsed.ok) return parsed;
  const email = normalizeEmail(parsed.data.email);

  await checkSignInService();
  later(() => sendIfUnconfirmed(email));
  return { ok: true, data: { status: "check_email" } };
}

/** Also used when an unconfirmed account asks for a password reset. */
export async function sendIfUnconfirmed(email: string) {
  // Only a real email is counted, so nobody can use up the limit of an unused address.
  if ((await findAccountState(email)) !== "unconfirmed") return;
  const attempt = await beginAttempt("confirmation_email", [email]);
  if (!attempt) {
    logSecurityEvent("auth.rate_limited");
    return;
  }
  try {
    await sendConfirmationAgain(email);
  } catch (error) {
    await attempt.undo();
    throw error;
  }
}
