import { logSecurityEvent } from "@/platform/logging";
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

export async function signIn(input: unknown, context: Context): Promise<SignInResult> {
  const parsed = parseInput(signInInput, input);
  if (!parsed.ok) return parsed;
  const { password } = parsed.data;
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
    return answer("rejected");
  }
  await attempt.undo();
  return answer(outcome === "opened" ? "signed_in" : "confirm_first");
}
