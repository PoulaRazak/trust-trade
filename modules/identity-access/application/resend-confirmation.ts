import { logSecurityEvent } from "@/platform/logging";
import { parseInput } from "@/platform/validation";
import type { ResendResult } from "../contracts";
import { resendInput } from "../contracts/input";
import { findAccountState, sendConfirmationAgain } from "../data/accounts";
import { beginAttempt } from "../data/attempts";
import { normalizeEmail } from "./normalize-email";

/** The same answer for every valid address, so it never tells who has an account (FR-006). */
export async function resendConfirmation(input: unknown): Promise<ResendResult> {
  const parsed = parseInput(resendInput, input);
  if (!parsed.ok) return parsed;
  const email = normalizeEmail(parsed.data.email);

  // Only a real email is counted, so nobody can use up the limit of an unused address.
  if ((await findAccountState(email)) === "unconfirmed") {
    const attempt = await beginAttempt("confirmation_email", [email]);
    if (!attempt) logSecurityEvent("auth.rate_limited");
    else {
      try {
        await sendConfirmationAgain(email);
      } catch (error) {
        await attempt.undo();
        throw error;
      }
    }
  }
  return { ok: true, data: { status: "check_email" } };
}
