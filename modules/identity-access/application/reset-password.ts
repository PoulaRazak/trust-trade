import { logger, logSecurityEvent } from "@/platform/logging";
import { parseInput } from "@/platform/validation";
import type { ResetPasswordResult } from "../contracts";
import { newPasswordInput, tokenInput } from "../contracts/input";
import { clearSignInAttempts } from "../data/attempts";
import { findResetAddress, isCurrentPassword, savePassword } from "../data/password-reset";

const DEAD: ResetPasswordResult = { ok: true, data: { status: "link_invalid" } };

async function addressFor(tokenHash: unknown) {
  const parsed = parseInput(tokenInput, { tokenHash });
  return parsed.ok ? findResetAddress(parsed.data.tokenHash) : null;
}

/** Changes nothing, so a mail scanner that opens the link does not use it up. */
export const isResetLinkValid = async ({ tokenHash }: { tokenHash: unknown }) =>
  (await addressFor(tokenHash)) !== null;

/** Everything that can refuse a password comes first: only a good one uses the link up. */
export async function resetPassword(input: {
  tokenHash: unknown;
  password: unknown;
}): Promise<ResetPasswordResult> {
  const email = await addressFor(input.tokenHash);
  if (!email) return DEAD;
  const parsed = parseInput(newPasswordInput, { password: input.password });
  if (!parsed.ok) return parsed;
  const { password } = parsed.data;

  if (await isCurrentPassword(email, password)) {
    // When the form was sent twice, the first one may just have saved this password.
    if (!(await addressFor(input.tokenHash))) return DEAD;
    return {
      ok: false,
      error: { kind: "invalid_input", fieldErrors: { password: "same_as_current" } },
    };
  }
  if (!(await savePassword(input.tokenHash as string, password))) return DEAD;
  logSecurityEvent("auth.password_reset");
  try {
    await clearSignInAttempts(email);
  } catch {
    // The password is changed. At worst the person waits up to 15 minutes to sign in.
    logger.warn("account.attempt_not_removed");
  }
  return { ok: true, data: { status: "changed" } };
}
