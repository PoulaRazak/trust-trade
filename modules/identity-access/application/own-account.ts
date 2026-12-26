import { AppError } from "@/platform/errors";
import { logSecurityEvent } from "@/platform/logging";
import type { OwnAccount } from "../contracts";
import { readOwnAccount } from "../data/profiles";
import { can } from "./can";
import { requireUser } from "./require-user";

export async function getOwnAccount(): Promise<OwnAccount> {
  const user = await requireUser();
  if (!can(user, "account.read", { ownerId: user.id })) {
    logSecurityEvent("access.denied");
    throw new AppError("not_allowed");
  }
  const account = await readOwnAccount(user.id);
  if (!account) throw new AppError("not_found");
  return account;
}
