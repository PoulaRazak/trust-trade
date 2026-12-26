import { cache } from "react";
import { AppError } from "@/platform/errors";
import { readCurrentUser } from "../data/sessions";

/** Read once per request. Never put the result in a shared cache (FR-018). */
export const getCurrentUser = cache(readCurrentUser);

/**
 * Only decides what to show, never what is allowed. During an outage the answer is no, so
 * the header and the forms still work.
 */
export async function isSignedIn(): Promise<boolean> {
  try {
    return (await getCurrentUser()) !== null;
  } catch (error) {
    if (error instanceof AppError && error.kind === "temporarily_unavailable") return false;
    throw error;
  }
}
