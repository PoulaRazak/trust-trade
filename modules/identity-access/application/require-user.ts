import { AppError } from "@/platform/errors";
import { logSecurityEvent } from "@/platform/logging";
import type { CurrentUser } from "../contracts";
import { getCurrentUser } from "./current-user";

/** Every protected use case calls this itself. A redirect is never the only check. */
export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (user) return user;
  logSecurityEvent("access.denied");
  throw new AppError("not_signed_in");
}
