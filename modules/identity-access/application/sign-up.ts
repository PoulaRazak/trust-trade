import { logSecurityEvent } from "@/platform/logging";
import { parseInput } from "@/platform/validation";
import type { Context, SignUpResult } from "../contracts";
import { signUpInput } from "../contracts/input";
import { createAccount, deleteExpiredAccount, findAccountState } from "../data/accounts";
import { beginAttempt } from "../data/attempts";
import { isReservedName } from "./names";
import { normalizeEmail } from "./normalize-email";

const ALREADY_USED: SignUpResult = {
  ok: false,
  error: { kind: "invalid_input", fieldErrors: { email: "already_used" } },
};
const WAIT: SignUpResult = { ok: true, data: { status: "wait" } };

function refuse(): SignUpResult {
  logSecurityEvent("auth.rate_limited");
  return WAIT;
}

export async function signUp(input: unknown, context: Context): Promise<SignUpResult> {
  const parsed = parseInput(signUpInput, input);
  if (!parsed.ok) return parsed;
  const { displayName, password } = parsed.data;
  if (isReservedName(displayName)) {
    return {
      ok: false,
      error: { kind: "invalid_input", fieldErrors: { displayName: "reserved" } },
    };
  }
  const email = normalizeEmail(parsed.data.email);

  const attempt = await beginAttempt("sign_up", [context.source]);
  if (!attempt) return refuse();
  try {
    const state = await findAccountState(email);
    if (state === "expired") await deleteExpiredAccount(email);
    else if (state !== "none") return ALREADY_USED;

    // Counted before the email is sent, so two quick sign-ups can't both send one.
    const message = await beginAttempt("confirmation_email", [email]);
    if (!message) {
      // The first of two quick sign-ups may have finished in between.
      return (await findAccountState(email)) === "none" ? refuse() : ALREADY_USED;
    }
    try {
      const outcome = await createAccount({ email, password, displayName, lang: context.lang });
      if (outcome === "created") return { ok: true, data: { status: "check_email" } };
      await message.undo();
      return ALREADY_USED;
    } catch (error) {
      await message.undo();
      throw error;
    }
  } catch (error) {
    await attempt.undo();
    throw error;
  }
}
