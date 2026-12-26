import { parseInput } from "@/platform/validation";
import type { ConfirmResult } from "../contracts";
import { confirmInput } from "../contracts/input";
import { confirmAddress } from "../data/accounts";

/** The person signs in afterwards: the link may have been opened by someone else. */
export async function confirmEmail(input: unknown): Promise<ConfirmResult> {
  const parsed = parseInput(confirmInput, input);
  const confirmed = parsed.ok && (await confirmAddress(parsed.data.tokenHash));
  return { ok: true, data: { status: confirmed ? "confirmed" : "link_invalid" } };
}
