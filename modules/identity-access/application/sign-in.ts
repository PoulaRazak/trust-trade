import { logger, logSecurityEvent } from "@/platform/logging";
import { parseInput } from "@/platform/validation";
import type { Context, SignInResult } from "../contracts";
import { signInInput } from "../contracts/input";
import { beginAttempt } from "../data/attempts";
import { openSession } from "../data/sessions";
import { normalizeEmail } from "./normalize-email";

const answer = (status: "signed_in" | "rejected" | "confirm_first" | "wait"): SignInResult => ({
  ok: true,
  data: { status },
});

/**
 * Checking a password takes longer than finding no account. Without a shared minimum, the
 * time of a refusal would tell who has an account (FR-009).
 */
const REFUSAL_MS = 500;

export async function signIn(input: unknown, context: Context): Promise<SignInResult> {
  const parsed = parseInput(signInInput, input);
  if (!parsed.ok) return parsed;
  const { password } = parsed.data;
  const minimum = new Promise((resolve) => setTimeout(resolve, REFUSAL_MS));
  const email = normalizeEmail(parsed.data.email);

  // Counted before the password is checked, whether or not the address has an account.
  const attempt = await beginAttempt("sign_in", [email, context.source]);
  if (!attempt) {
    logSecurityEvent("auth.rate_limited");
    return answer("wait");
  }
  let outcome;
  try {
    outcome = await openSession(email, password);
  } catch (error) {
    await attempt.undo();
    throw error;
  }
  if (outcome === "wrong") {
    logSecurityEvent("auth.sign_in_failed");
    await minimum;
    return answer("rejected");
  }
  try {
    await attempt.undo();
  } catch {
    // The person is signed in. At worst one attempt too many is counted for 15 minutes.
    logger.warn("account.attempt_not_removed");
  }
  return answer(outcome === "opened" ? "signed_in" : "confirm_first");
}
